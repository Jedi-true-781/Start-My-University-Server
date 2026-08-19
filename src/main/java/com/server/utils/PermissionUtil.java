package com.server.utils;

import org.bukkit.command.CommandSender;

/**
 * Central place for permission node checks so nodes stay consistent across commands.
 */
public final class PermissionUtil {

    public static final String ADMIN = "serverplugin.admin";
    public static final String TPA = "serverplugin.tpa";
    public static final String HOME = "serverplugin.home";
    public static final String SETHOME = "serverplugin.sethome";
    public static final String WARP = "serverplugin.warp";
    public static final String SETWARP = "serverplugin.setwarp";
    public static final String BAN = "serverplugin.ban";
    public static final String KICK = "serverplugin.kick";
    public static final String MUTE = "serverplugin.mute";
    public static final String BROADCAST = "serverplugin.broadcast";
    public static final String RELOAD = "serverplugin.reload";
    public static final String MSG = "serverplugin.msg";
    public static final String ECONOMY = "serverplugin.economy";
    public static final String ECONOMY_PAY = "serverplugin.economy.pay";
    public static final String ECONOMY_ADMIN = "serverplugin.economy.admin";
    public static final String SPAWN = "serverplugin.spawn";
    public static final String SETSPAWN = "serverplugin.setspawn";
    public static final String BYPASS_COOLDOWN = "serverplugin.bypass.cooldown";

    private PermissionUtil() {
    }

    public static boolean has(CommandSender sender, String node) {
        return sender.hasPermission(node) || sender.hasPermission(ADMIN);
    }
}
