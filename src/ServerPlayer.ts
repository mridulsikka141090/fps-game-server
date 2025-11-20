// ServerPlayer class to represent a player on the server
export interface PlayerState {
  id: string;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  velocity: { x: number; y: number; z: number };
  health: number;
  isAlive: boolean;
  timestamp: number;
}

export class ServerPlayer {
  public id: string;
  public position: { x: number; y: number; z: number };
  public rotation: { x: number; y: number; z: number };
  public velocity: { x: number; y: number; z: number };
  public health: number;
  public isAlive: boolean;
  public timestamp: number;
  private respawnTimer: NodeJS.Timeout | null = null;

  constructor(id: string, spawnPosition: { x: number; y: number; z: number }) {
    this.id = id;
    this.position = { ...spawnPosition };
    this.rotation = { x: 0, y: 0, z: 0 };
    this.velocity = { x: 0, y: 0, z: 0 };
    this.health = 100;
    this.isAlive = true;
    this.timestamp = Date.now();
  }

  public getState(): PlayerState {
    return {
      id: this.id,
      position: { ...this.position },
      rotation: { ...this.rotation },
      velocity: { ...this.velocity },
      health: this.health,
      isAlive: this.isAlive,
      timestamp: this.timestamp
    };
  }

  public updateState(state: Partial<PlayerState>): void {
    if (state.position) this.position = { ...state.position };
    if (state.rotation) this.rotation = { ...state.rotation };
    if (state.velocity) this.velocity = { ...state.velocity };
    if (state.health !== undefined) this.health = state.health;
    if (state.isAlive !== undefined) this.isAlive = state.isAlive;
    this.timestamp = Date.now();
  }

  public takeDamage(amount: number): boolean {
    if (!this.isAlive) return false;

    this.health = Math.max(0, this.health - amount);
    this.timestamp = Date.now();

    if (this.health <= 0) {
      this.isAlive = false;
      return true; // Player died
    }

    return false; // Player still alive
  }

  public respawn(spawnPosition: { x: number; y: number; z: number }): void {
    this.position = { ...spawnPosition };
    this.rotation = { x: 0, y: 0, z: 0 };
    this.velocity = { x: 0, y: 0, z: 0 };
    this.health = 100;
    this.isAlive = true;
    this.timestamp = Date.now();
    
    // Clear any existing respawn timer
    if (this.respawnTimer) {
      clearTimeout(this.respawnTimer);
      this.respawnTimer = null;
    }
  }

  public scheduleRespawn(
    spawnPosition: { x: number; y: number; z: number },
    callback: () => void,
    delayMs: number = 3000
  ): void {
    // Clear any existing respawn timer
    if (this.respawnTimer) {
      clearTimeout(this.respawnTimer);
    }

    this.respawnTimer = setTimeout(() => {
      this.respawn(spawnPosition);
      callback();
      this.respawnTimer = null;
    }, delayMs);
  }

  public clearRespawnTimer(): void {
    if (this.respawnTimer) {
      clearTimeout(this.respawnTimer);
      this.respawnTimer = null;
    }
  }
}
