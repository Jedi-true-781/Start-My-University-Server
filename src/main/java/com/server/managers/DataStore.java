package com.server.managers;

import com.server.data.PlayerData;

import java.util.UUID;

/**
 * Storage abstraction for player data persistence. Implementations may back
 * onto flat files or a relational database; callers should not care which.
 */
public interface DataStore {

    void init();

    PlayerData load(UUID uuid, String fallbackName);

    void save(PlayerData data);

    void close();
}
