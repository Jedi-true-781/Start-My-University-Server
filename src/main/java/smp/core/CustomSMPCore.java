package smp.core;

import org.bukkit.plugin.java.JavaPlugin;

/**
 * Main entry point for the CustomSMPCore plugin.
 *
 * Phase 1 goal: prove that Java, Maven, Paper, and this plugin's build
 * pipeline all work together end to end. Later phases attach real managers
 * (authentication, economy, auction house, cosmetics, menus) here instead
 * of rewriting the lifecycle wiring every time.
 */
public class CustomSMPCore extends JavaPlugin {

    @Override
    public void onLoad() {
        getLogger().info("CustomSMPCore loading (Phase 1 skeleton)...");
    }

    @Override
    public void onEnable() {
        saveDefaultConfig();
        getLogger().info("CustomSMPCore enabled successfully. Phase 1 checkpoint: plugin pipeline works.");
    }

    @Override
    public void onDisable() {
        getLogger().info("CustomSMPCore disabling, see you next time.");
    }
}
