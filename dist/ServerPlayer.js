export class ServerPlayer {
    constructor(id, spawnPosition) {
        this.respawnTimer = null;
        this.id = id;
        this.position = { ...spawnPosition };
        this.rotation = { x: 0, y: 0, z: 0 };
        this.velocity = { x: 0, y: 0, z: 0 };
        this.health = 100;
        this.isAlive = true;
        this.timestamp = Date.now();
    }
    getState() {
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
    updateState(state) {
        if (state.position)
            this.position = { ...state.position };
        if (state.rotation)
            this.rotation = { ...state.rotation };
        if (state.velocity)
            this.velocity = { ...state.velocity };
        if (state.health !== undefined)
            this.health = state.health;
        if (state.isAlive !== undefined)
            this.isAlive = state.isAlive;
        this.timestamp = Date.now();
    }
    takeDamage(amount) {
        if (!this.isAlive)
            return false;
        this.health = Math.max(0, this.health - amount);
        this.timestamp = Date.now();
        if (this.health <= 0) {
            this.isAlive = false;
            return true; // Player died
        }
        return false; // Player still alive
    }
    respawn(spawnPosition) {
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
    scheduleRespawn(spawnPosition, callback, delayMs = 3000) {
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
    clearRespawnTimer() {
        if (this.respawnTimer) {
            clearTimeout(this.respawnTimer);
            this.respawnTimer = null;
        }
    }
}
