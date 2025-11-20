// PlayerManager class to manage all connected players
import { ServerPlayer } from './ServerPlayer.js';
export class PlayerManager {
    constructor() {
        this.players = new Map();
        this.currentSpawnIndex = 0;
        // Initialize spawn points (at least 3, positioned 20+ units apart)
        // These match the client map spawn points (100x100 map, coordinates 0-99)
        this.spawnPoints = [
            { x: 25, y: 1, z: 25 }, // Top-left quadrant
            { x: 75, y: 1, z: 25 }, // Top-right quadrant
            { x: 50, y: 1, z: 75 }, // Bottom-center
        ];
    }
    addPlayer(id) {
        const spawnPosition = this.getNextSpawnPoint();
        const player = new ServerPlayer(id, spawnPosition);
        this.players.set(id, player);
        return player;
    }
    removePlayer(id) {
        const player = this.players.get(id);
        if (player) {
            // Clean up any pending respawn timers
            player.clearRespawnTimer();
            this.players.delete(id);
        }
    }
    getPlayer(id) {
        return this.players.get(id);
    }
    getAllPlayers() {
        return Array.from(this.players.values());
    }
    getPlayerStates() {
        return this.getAllPlayers().map(player => player.getState());
    }
    getNextSpawnPoint() {
        const spawnPoint = this.spawnPoints[this.currentSpawnIndex];
        this.currentSpawnIndex = (this.currentSpawnIndex + 1) % this.spawnPoints.length;
        return { ...spawnPoint };
    }
    getPlayerCount() {
        return this.players.size;
    }
    processDamage(targetId, damage) {
        const player = this.players.get(targetId);
        if (!player) {
            return null;
        }
        const died = player.takeDamage(damage);
        return {
            died,
            newHealth: player.health
        };
    }
    respawnPlayer(playerId) {
        const player = this.players.get(playerId);
        if (!player) {
            return false;
        }
        const spawnPosition = this.getNextSpawnPoint();
        player.respawn(spawnPosition);
        return true;
    }
    schedulePlayerRespawn(playerId, callback, delayMs = 3000) {
        const player = this.players.get(playerId);
        if (!player) {
            return false;
        }
        const spawnPosition = this.getNextSpawnPoint();
        player.scheduleRespawn(spawnPosition, callback, delayMs);
        return true;
    }
}
