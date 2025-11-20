// PlayerManager class to manage all connected players
import { ServerPlayer, PlayerState } from './ServerPlayer.js';

export class PlayerManager {
  private players: Map<string, ServerPlayer>;
  private spawnPoints: Array<{ x: number; y: number; z: number }>;
  private currentSpawnIndex: number;

  constructor() {
    this.players = new Map();
    this.currentSpawnIndex = 0;
    
    // Initialize spawn points (at least 3, positioned 20+ units apart)
    // These match the client map spawn points (100x100 map, coordinates 0-99)
    this.spawnPoints = [
      { x: 25, y: 1, z: 25 },   // Top-left quadrant
      { x: 75, y: 1, z: 25 },   // Top-right quadrant
      { x: 50, y: 1, z: 75 },   // Bottom-center
    ];
  }

  public addPlayer(id: string): ServerPlayer {
    const spawnPosition = this.getNextSpawnPoint();
    const player = new ServerPlayer(id, spawnPosition);
    this.players.set(id, player);
    return player;
  }

  public removePlayer(id: string): void {
    const player = this.players.get(id);
    if (player) {
      // Clean up any pending respawn timers
      player.clearRespawnTimer();
      this.players.delete(id);
    }
  }

  public getPlayer(id: string): ServerPlayer | undefined {
    return this.players.get(id);
  }

  public getAllPlayers(): ServerPlayer[] {
    return Array.from(this.players.values());
  }

  public getPlayerStates(): PlayerState[] {
    return this.getAllPlayers().map(player => player.getState());
  }

  public getNextSpawnPoint(): { x: number; y: number; z: number } {
    const spawnPoint = this.spawnPoints[this.currentSpawnIndex];
    this.currentSpawnIndex = (this.currentSpawnIndex + 1) % this.spawnPoints.length;
    return { ...spawnPoint };
  }

  public getPlayerCount(): number {
    return this.players.size;
  }

  public processDamage(targetId: string, damage: number): { died: boolean; newHealth: number } | null {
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

  public respawnPlayer(playerId: string): boolean {
    const player = this.players.get(playerId);
    if (!player) {
      return false;
    }

    const spawnPosition = this.getNextSpawnPoint();
    player.respawn(spawnPosition);
    return true;
  }

  public schedulePlayerRespawn(
    playerId: string,
    callback: () => void,
    delayMs: number = 3000
  ): boolean {
    const player = this.players.get(playerId);
    if (!player) {
      return false;
    }

    const spawnPosition = this.getNextSpawnPoint();
    player.scheduleRespawn(spawnPosition, callback, delayMs);
    return true;
  }
}
