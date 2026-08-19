package com.server.managers;

import com.server.ServerPlugin;
import com.server.data.ServerConfig;
import com.server.utils.ColorUtil;
import com.server.utils.FileUtil;
import org.bukkit.configuration.file.YamlConfiguration;

/**
 * Owns loading and hot-reloading of config.yml, messages.yml and warps.yml.
 * Other managers pull their settings from here rather than touching files
 * directly, so a single {@link #reload()} call refreshes the whole plugin.
 */
public class ConfigManager {

    private final ServerPlugin plugin;

    private YamlConfiguration config;
    private YamlConfiguration messages;
    private final ServerConfig serverConfig = new ServerConfig();

    public ConfigManager(ServerPlugin plugin) {
        this.plugin = plugin;
    }

    public void load() {
        config = FileUtil.loadYaml(plugin, "config.yml");
        messages = FileUtil.loadYaml(plugin, "messages.yml");
        FileUtil.ensureFile(plugin, "warps.yml");
        serverConfig.load(config);
    }

    public void reload() {
        load();
        plugin.getLogger().info("Configuration reloaded.");
    }

    public YamlConfiguration getConfig() {
        return config;
    }

    public YamlConfiguration getMessages() {
        return messages;
    }

    public ServerConfig getServerConfig() {
        return serverConfig;
    }

    /**
     * Returns a fully colorized, prefixed message ready to send as-is.
     * Safe to pass through {@link ColorUtil#replacePlaceholders} afterwards
     * for substitution - colorizing an already-colorized string is a no-op.
     */
    public String getMessage(String path) {
        String prefix = messages.getString("prefix", "");
        String message = messages.getString(path, "&cMissing message: " + path);
        return ColorUtil.colorize(prefix + message);
    }

    /**
     * Same as {@link #getMessage(String)} but without the configured prefix
     * prepended - used for messages that stand alone (kick reasons, chat
     * formats, broadcasts).
     */
    public String getRawMessage(String path) {
        return ColorUtil.colorize(messages.getString(path, "&cMissing message: " + path));
    }
}
