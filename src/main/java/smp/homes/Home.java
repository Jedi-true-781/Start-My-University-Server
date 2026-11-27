package smp.homes;

/**
 * A single named private home belonging to one player. The name keeps
 * its original display casing, but is compared case-insensitively
 * everywhere (see {@link HomeService}) so "Base" and "base" are treated
 * as the same home.
 */
public final class Home {

    private final String name;
    private final HomeLocation location;

    public Home(String name, HomeLocation location) {
        this.name = name;
        this.location = location;
    }

    public String getName() {
        return name;
    }

    public HomeLocation getLocation() {
        return location;
    }
}
