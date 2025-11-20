// Main entry point for the FPS game server
import express from 'express';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { PlayerManager } from './PlayerManager.js';
import { HitValidator } from './HitValidator.js';
const app = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 3001;
// Initialize Socket.io with CORS configuration
const io = new SocketIOServer(httpServer, {
    cors: {
        origin: '*', // Allow all origins for MVP
        methods: ['GET', 'POST']
    }
});
// GameServer class to manage connections and game state
class GameServer {
    constructor(io) {
        this.io = io;
        this.playerManager = new PlayerManager();
        this.hitValidator = new HitValidator(100, 200); // 100 units range, 200ms cooldown
        this.setupConnectionHandlers();
    }
    setupConnectionHandlers() {
        this.io.on('connection', (socket) => {
            console.log(`Player connected: ${socket.id}`);
            this.onPlayerConnect(socket);
            socket.on('disconnect', () => {
                console.log(`Player disconnected: ${socket.id}`);
                this.onPlayerDisconnect(socket.id);
            });
            // Handle player state updates
            socket.on('player_update', (state) => {
                this.onPlayerUpdate(socket.id, state);
            });
            // Handle hit events
            socket.on('hit_event', (data) => {
                this.onHitEvent(socket.id, data.targetId, data.damage);
            });
        });
    }
    onPlayerConnect(socket) {
        // Add player to game state with spawn point
        const player = this.playerManager.addPlayer(socket.id);
        const playerState = player.getState();
        // Send current player their ID and initial state
        socket.emit('player_connected', {
            playerId: socket.id,
            state: playerState
        });
        // Notify all other players about the new player
        socket.broadcast.emit('player_joined', playerState);
        // Send the new player all existing players
        const existingPlayers = this.playerManager.getAllPlayers()
            .filter(p => p.id !== socket.id)
            .map(p => p.getState());
        socket.emit('existing_players', existingPlayers);
        console.log(`Total players: ${this.playerManager.getPlayerCount()}`);
    }
    onPlayerDisconnect(playerId) {
        // Remove player from game state
        this.playerManager.removePlayer(playerId);
        // Clear hit validator history for this player
        this.hitValidator.clearPlayerHistory(playerId);
        // Notify all remaining players
        this.io.emit('player_left', { playerId });
        console.log(`Total players: ${this.playerManager.getPlayerCount()}`);
    }
    onPlayerUpdate(playerId, state) {
        const player = this.playerManager.getPlayer(playerId);
        if (!player)
            return;
        // Update player state
        player.updateState(state);
        // Broadcast updated state to all other players
        this.io.emit('player_update', {
            playerId,
            state: player.getState()
        });
    }
    onHitEvent(shooterId, targetId, damage) {
        const shooter = this.playerManager.getPlayer(shooterId);
        const target = this.playerManager.getPlayer(targetId);
        // Validate both players exist
        if (!shooter || !target) {
            console.log(`Hit validation failed: Invalid players (shooter: ${!!shooter}, target: ${!!target})`);
            return;
        }
        // Validate hit using HitValidator
        if (!this.hitValidator.validateHit(shooter, target)) {
            console.log(`Hit validation failed: shooter=${shooterId}, target=${targetId}`);
            return;
        }
        // Process damage
        const result = this.playerManager.processDamage(targetId, damage);
        if (!result)
            return;
        // Broadcast confirmed hit to all clients
        this.io.emit('hit_confirmed', {
            shooterId,
            targetId,
            damage,
            newHealth: result.newHealth,
            died: result.died
        });
        console.log(`Hit confirmed: ${shooterId} -> ${targetId} (${damage} damage, health: ${result.newHealth})`);
        // If player died, schedule respawn
        if (result.died) {
            console.log(`Player ${targetId} eliminated by ${shooterId}`);
            // Schedule respawn after 3 seconds
            this.playerManager.schedulePlayerRespawn(targetId, () => {
                const respawnedPlayer = this.playerManager.getPlayer(targetId);
                if (respawnedPlayer) {
                    console.log(`Player ${targetId} respawned`);
                    // Broadcast respawn to all clients
                    this.io.emit('player_respawned', {
                        playerId: targetId,
                        state: respawnedPlayer.getState()
                    });
                }
            }, 3000);
        }
    }
    getPlayerCount() {
        return this.playerManager.getPlayerCount();
    }
    getPlayerManager() {
        return this.playerManager;
    }
}
// Initialize GameServer
const gameServer = new GameServer(io);
app.get('/health', (_req, res) => {
    res.json({
        status: 'ok',
        players: gameServer.getPlayerCount()
    });
});
httpServer.listen(PORT, () => {
    console.log(`FPS Game Server running on port ${PORT}`);
    console.log(`WebSocket server ready for connections`);
});
