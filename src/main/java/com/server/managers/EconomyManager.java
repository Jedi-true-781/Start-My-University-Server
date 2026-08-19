package com.server.managers;

import com.server.ServerPlugin;
import com.server.data.PlayerData;
import org.bukkit.entity.Player;

import java.util.UUID;

/**
 * Simple virtual-currency economy backed by the balance stored on each
 * player's {@link PlayerData}. Not a Vault provider by design (keeping the
 * framework dependency-free); can be wrapped by a Vault bridge later.
 */
public class EconomyManager {

    private final ServerPlugin plugin;

    public EconomyManager(ServerPlugin plugin) {
        this.plugin = plugin;
    }

    public boolean isEnabled() {
        return plugin.getConfigManager().getConfig().getBoolean("economy.enabled", true);
    }

    public double getStartingBalance() {
        return plugin.getConfigManager().getConfig().getDouble("economy.starting-balance", 100.0);
    }

    public String formatCurrency(double amount) {
        String symbol = plugin.getConfigManager().getConfig().getString("economy.currency-symbol", "$");
        return symbol + String.format("%,.2f", amount);
    }

    public double getBalance(UUID uuid) {
        PlayerData data = resolve(uuid);
        return data != null ? data.getBalance() : 0;
    }

    public boolean has(UUID uuid, double amount) {
        return getBalance(uuid) >= amount;
    }

    public void deposit(UUID uuid, double amount) {
        PlayerData data = resolve(uuid);
        if (data != null) {
            data.setBalance(data.getBalance() + amount);
            persistIfOffline(data);
        }
    }

    public boolean withdraw(UUID uuid, double amount) {
        PlayerData data = resolve(uuid);
        if (data == null || data.getBalance() < amount) {
            return false;
        }
        data.setBalance(data.getBalance() - amount);
        persistIfOffline(data);
        return true;
    }

    public void setBalance(UUID uuid, double amount) {
        PlayerData data = resolve(uuid);
        if (data != null) {
            data.setBalance(amount);
            persistIfOffline(data);
        }
    }

    public boolean transfer(Player from, UUID to, double amount) {
        if (!withdraw(from.getUniqueId(), amount)) {
            return false;
        }
        deposit(to, amount);
        return true;
    }

    private PlayerData resolve(UUID uuid) {
        PlayerData cached = plugin.getPlayerManager().getPlayerData(uuid);
        if (cached != null) {
            return cached;
        }
        return plugin.getPlayerManager().loadOffline(uuid, null);
    }

    private void persistIfOffline(PlayerData data) {
        if (!plugin.getPlayerManager().isLoaded(data.getUuid())) {
            plugin.getDatabaseManager().saveAsync(data);
        }
    }
}
