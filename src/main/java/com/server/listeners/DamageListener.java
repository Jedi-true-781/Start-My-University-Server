package com.server.listeners;

import com.server.ServerPlugin;
import com.server.data.PlayerData;
import org.bukkit.entity.EntityType;
import org.bukkit.entity.LivingEntity;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.Listener;
import org.bukkit.event.entity.EntityDamageByEntityEvent;
import org.bukkit.event.entity.EntityDamageEvent;
import org.bukkit.event.entity.EntityDeathEvent;
import org.bukkit.event.entity.PlayerDeathEvent;

/**
 * Handles PvP toggling, teleport-cancel-on-damage, and death/kill statistics.
 */
public class DamageListener implements Listener {

    private final ServerPlugin plugin;

    public DamageListener(ServerPlugin plugin) {
        this.plugin = plugin;
    }

    @EventHandler(ignoreCancelled = true)
    public void onDamage(EntityDamageEvent event) {
        if (!(event.getEntity() instanceof Player)) {
            return;
        }
        Player player = (Player) event.getEntity();

        if (event instanceof EntityDamageByEntityEvent) {
            EntityDamageByEntityEvent damageByEntity = (EntityDamageByEntityEvent) event;
            if (damageByEntity.getDamager() instanceof Player
                    && !plugin.getConfigManager().getServerConfig().isPvpEnabled()
                    && !player.hasPermission("serverplugin.bypass.pvp")) {
                event.setCancelled(true);
                return;
            }
        }

        if (plugin.getTeleportManager().hasPendingTeleport(player)) {
            plugin.getTeleportManager().cancelIfDamaged(player);
        }
    }

    @EventHandler
    public void onDeath(PlayerDeathEvent event) {
        PlayerData victimData = plugin.getPlayerManager().getPlayerData(event.getEntity());
        if (victimData != null) {
            victimData.getStats().incrementDeaths();
        }

        Player killer = event.getEntity().getKiller();
        if (killer != null) {
            PlayerData killerData = plugin.getPlayerManager().getPlayerData(killer);
            if (killerData != null) {
                killerData.getStats().incrementPlayerKills();
            }
        }
    }

    @EventHandler
    public void onEntityDeath(EntityDeathEvent event) {
        if (event instanceof PlayerDeathEvent) {
            return;
        }
        LivingEntity entity = event.getEntity();
        Player killer = entity.getKiller();
        if (killer == null || entity.getType() == EntityType.PLAYER) {
            return;
        }
        PlayerData data = plugin.getPlayerManager().getPlayerData(killer);
        if (data != null) {
            data.getStats().incrementMobsKilled();
        }
    }
}
