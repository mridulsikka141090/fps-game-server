export class HitValidator {
    constructor(maxHitDistance = 100, hitCooldown = 200) {
        this.maxHitDistance = maxHitDistance;
        this.hitCooldown = hitCooldown; // milliseconds
        this.lastHitTimes = new Map();
    }
    /**
     * Validates a hit event from a shooter to a target
     * @param shooter The player who fired the shot
     * @param target The player who was hit
     * @returns true if the hit is valid, false otherwise
     */
    validateHit(shooter, target) {
        // Validate shooter and target are alive
        if (!shooter.isAlive || !target.isAlive) {
            return false;
        }
        // Validate shooter is not targeting themselves
        if (shooter.id === target.id) {
            return false;
        }
        // Check distance is within weapon range
        if (!this.isWithinRange(shooter.position, target.position)) {
            return false;
        }
        // Validate hit timing against fire rate
        if (!this.canShoot(shooter.id)) {
            return false;
        }
        // Record this hit time
        this.lastHitTimes.set(shooter.id, Date.now());
        return true;
    }
    /**
     * Checks if the distance between two positions is within weapon range
     * @param pos1 First position
     * @param pos2 Second position
     * @returns true if within range, false otherwise
     */
    isWithinRange(pos1, pos2) {
        const dx = pos2.x - pos1.x;
        const dy = pos2.y - pos1.y;
        const dz = pos2.z - pos1.z;
        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
        return distance <= this.maxHitDistance;
    }
    /**
     * Checks if a shooter can fire based on fire rate cooldown
     * @param shooterId The ID of the shooter
     * @returns true if the shooter can fire, false if still in cooldown
     */
    canShoot(shooterId) {
        const lastHitTime = this.lastHitTimes.get(shooterId);
        if (!lastHitTime) {
            return true; // First shot, always allowed
        }
        const timeSinceLastHit = Date.now() - lastHitTime;
        return timeSinceLastHit >= this.hitCooldown;
    }
    /**
     * Clears the hit history for a player (useful when they disconnect)
     * @param shooterId The ID of the shooter
     */
    clearPlayerHistory(shooterId) {
        this.lastHitTimes.delete(shooterId);
    }
    /**
     * Gets the remaining cooldown time for a shooter
     * @param shooterId The ID of the shooter
     * @returns milliseconds remaining in cooldown, or 0 if can shoot
     */
    getRemainingCooldown(shooterId) {
        const lastHitTime = this.lastHitTimes.get(shooterId);
        if (!lastHitTime) {
            return 0;
        }
        const timeSinceLastHit = Date.now() - lastHitTime;
        const remaining = this.hitCooldown - timeSinceLastHit;
        return Math.max(0, remaining);
    }
}
