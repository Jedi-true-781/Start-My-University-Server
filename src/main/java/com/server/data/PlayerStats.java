package com.server.data;

/**
 * Tracks cumulative statistics for a player across sessions.
 */
public class PlayerStats {

    private int joins;
    private long blocksBroken;
    private long blocksPlaced;
    private int mobsKilled;
    private int deaths;
    private int playerKills;
    private long firstJoin;
    private long lastJoin;
    private long lastQuit;
    private long totalPlaytimeMillis;

    public int getJoins() {
        return joins;
    }

    public void incrementJoins() {
        this.joins++;
    }

    public long getBlocksBroken() {
        return blocksBroken;
    }

    public void incrementBlocksBroken() {
        this.blocksBroken++;
    }

    public long getBlocksPlaced() {
        return blocksPlaced;
    }

    public void incrementBlocksPlaced() {
        this.blocksPlaced++;
    }

    public int getMobsKilled() {
        return mobsKilled;
    }

    public void incrementMobsKilled() {
        this.mobsKilled++;
    }

    public int getDeaths() {
        return deaths;
    }

    public void incrementDeaths() {
        this.deaths++;
    }

    public int getPlayerKills() {
        return playerKills;
    }

    public void incrementPlayerKills() {
        this.playerKills++;
    }

    public long getFirstJoin() {
        return firstJoin;
    }

    public void setFirstJoin(long firstJoin) {
        this.firstJoin = firstJoin;
    }

    public long getLastJoin() {
        return lastJoin;
    }

    public void setLastJoin(long lastJoin) {
        this.lastJoin = lastJoin;
    }

    public long getLastQuit() {
        return lastQuit;
    }

    public void setLastQuit(long lastQuit) {
        this.lastQuit = lastQuit;
    }

    public long getTotalPlaytimeMillis() {
        return totalPlaytimeMillis;
    }

    public void addPlaytimeMillis(long millis) {
        this.totalPlaytimeMillis += millis;
    }

    public void setBlocksBroken(long blocksBroken) {
        this.blocksBroken = blocksBroken;
    }

    public void setBlocksPlaced(long blocksPlaced) {
        this.blocksPlaced = blocksPlaced;
    }

    public void setMobsKilled(int mobsKilled) {
        this.mobsKilled = mobsKilled;
    }

    public void setDeaths(int deaths) {
        this.deaths = deaths;
    }

    public void setPlayerKills(int playerKills) {
        this.playerKills = playerKills;
    }

    public void setJoins(int joins) {
        this.joins = joins;
    }

    public void setTotalPlaytimeMillis(long totalPlaytimeMillis) {
        this.totalPlaytimeMillis = totalPlaytimeMillis;
    }
}
