package com.server.commands;

import com.server.ServerPlugin;
import com.server.utils.ColorUtil;
import org.bukkit.Bukkit;
import org.bukkit.OfflinePlayer;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;

import java.util.Arrays;
import java.util.List;

/**
 * Handles /balance, /pay and /eco (admin currency management).
 */
public class EconomyCommand extends CommandBase {

    public EconomyCommand(ServerPlugin plugin) {
        super(plugin, null, false);
    }

    @Override
    protected void execute(CommandSender sender, String label, String[] args) {
        switch (label.toLowerCase()) {
            case "balance":
                handleBalance(sender, args);
                break;
            case "pay":
                handlePay(sender, args);
                break;
            case "eco":
                handleEco(sender, args);
                break;
            default:
                break;
        }
    }

    private void handleBalance(CommandSender sender, String[] args) {
        if (args.length == 0) {
            if (!(sender instanceof Player)) {
                sender.sendMessage(plugin.getConfigManager().getMessage("general.player-only"));
                return;
            }
            Player player = (Player) sender;
            sender.sendMessage(ColorUtil.replacePlaceholders(
                    plugin.getConfigManager().getMessage("economy.balance"),
                    "balance", plugin.getEconomyManager().formatCurrency(
                            plugin.getEconomyManager().getBalance(player.getUniqueId()))));
            return;
        }

        OfflinePlayer target = Bukkit.getOfflinePlayer(args[0]);
        sender.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getMessage("economy.balance-other"),
                "player", args[0],
                "balance", plugin.getEconomyManager().formatCurrency(
                        plugin.getEconomyManager().getBalance(target.getUniqueId()))));
    }

    private void handlePay(CommandSender sender, String[] args) {
        if (!(sender instanceof Player)) {
            sender.sendMessage(plugin.getConfigManager().getMessage("general.player-only"));
            return;
        }
        Player player = (Player) sender;
        if (args.length < 2) {
            sendUsage(player, "/pay <player> <amount>");
            return;
        }
        Player target = Bukkit.getPlayerExact(args[0]);
        if (target == null) {
            player.sendMessage(ColorUtil.replacePlaceholders(
                    plugin.getConfigManager().getMessage("general.player-not-found"), "player", args[0]));
            return;
        }
        double amount;
        try {
            amount = Double.parseDouble(args[1]);
        } catch (NumberFormatException e) {
            player.sendMessage(plugin.getConfigManager().getMessage("economy.pay-invalid-amount"));
            return;
        }
        if (amount <= 0) {
            player.sendMessage(plugin.getConfigManager().getMessage("economy.pay-invalid-amount"));
            return;
        }
        if (!plugin.getEconomyManager().transfer(player, target.getUniqueId(), amount)) {
            player.sendMessage(ColorUtil.replacePlaceholders(
                    plugin.getConfigManager().getMessage("economy.pay-insufficient-funds"),
                    "amount", plugin.getEconomyManager().formatCurrency(amount)));
            return;
        }
        player.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getMessage("economy.pay-success"),
                "player", target.getName(), "amount", plugin.getEconomyManager().formatCurrency(amount)));
        target.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getMessage("economy.pay-received"),
                "player", player.getName(), "amount", plugin.getEconomyManager().formatCurrency(amount)));
    }

    private void handleEco(CommandSender sender, String[] args) {
        if (args.length < 3) {
            sendUsage(sender, "/eco <give|take|set> <player> <amount>");
            return;
        }
        OfflinePlayer target = Bukkit.getOfflinePlayer(args[1]);
        double amount;
        try {
            amount = Double.parseDouble(args[2]);
        } catch (NumberFormatException e) {
            sender.sendMessage(plugin.getConfigManager().getMessage("economy.pay-invalid-amount"));
            return;
        }

        switch (args[0].toLowerCase()) {
            case "give":
                plugin.getEconomyManager().deposit(target.getUniqueId(), amount);
                sender.sendMessage(ColorUtil.replacePlaceholders(
                        plugin.getConfigManager().getMessage("economy.eco-given"),
                        "amount", plugin.getEconomyManager().formatCurrency(amount), "player", args[1]));
                break;
            case "take":
                plugin.getEconomyManager().withdraw(target.getUniqueId(), amount);
                sender.sendMessage(ColorUtil.replacePlaceholders(
                        plugin.getConfigManager().getMessage("economy.eco-taken"),
                        "amount", plugin.getEconomyManager().formatCurrency(amount), "player", args[1]));
                break;
            case "set":
                plugin.getEconomyManager().setBalance(target.getUniqueId(), amount);
                sender.sendMessage(ColorUtil.replacePlaceholders(
                        plugin.getConfigManager().getMessage("economy.eco-set"),
                        "player", args[1], "amount", plugin.getEconomyManager().formatCurrency(amount)));
                break;
            default:
                sendUsage(sender, "/eco <give|take|set> <player> <amount>");
                break;
        }
    }

    @Override
    protected List<String> tabComplete(CommandSender sender, String label, String[] args) {
        if ("eco".equalsIgnoreCase(label) && args.length == 1) {
            return Arrays.asList("give", "take", "set");
        }
        return super.tabComplete(sender, label, args);
    }
}
