export type HerdrPersonaConfig = {
  packages?: string[];
  [key: string]: unknown;
};

export type HerdrConfig = {
  defaultExtensions?: string[];
  personas?: Record<string, HerdrPersonaConfig>;
  [key: string]: unknown;
};

export type HerdrMigrationResult = {
  config: HerdrConfig;
  migratedExtensions: string[];
  unresolvedExtensions: string[];
  changed: boolean;
};

const EXTENSION_PACKAGE_RULES = [
  { marker: "pi-smart-router", packageName: "pi-smart-router" },
  { marker: "pi-hyper-provider", packageName: "pi-hyper-provider" },
] as const;

const packageForExtension = (extension: string): string | undefined => {
  const match = EXTENSION_PACKAGE_RULES.find(({ marker }) => extension.includes(marker));
  return match?.packageName;
};

/**
 * Migrate the removed Herdr defaultExtensions setting into persona package
 * loadouts. Unknown extension paths are reported and deliberately not guessed.
 */
export const migrateHerdrConfig = (input: HerdrConfig): HerdrMigrationResult => {
  const extensions = Array.isArray(input.defaultExtensions) ? input.defaultExtensions : [];
  const migratedExtensions: string[] = [];
  const unresolvedExtensions: string[] = [];
  const packages = new Set<string>();

  for (const extension of extensions) {
    if (typeof extension !== "string") continue;
    const packageName = packageForExtension(extension);
    if (packageName) {
      packages.add(packageName);
      migratedExtensions.push(extension);
    } else {
      unresolvedExtensions.push(extension);
    }
  }

  const personas = input.personas ? { ...input.personas } : undefined;
  if (personas && packages.size > 0) {
    for (const [name, persona] of Object.entries(personas)) {
      const existing = Array.isArray(persona.packages) ? persona.packages : [];
      personas[name] = {
        ...persona,
        packages: [...new Set([...existing, ...packages])],
      };
    }
  }

  const config: HerdrConfig = { ...input };
  if (personas) config.personas = personas;
  if (extensions.length > 0) delete config.defaultExtensions;

  return {
    config,
    migratedExtensions,
    unresolvedExtensions,
    changed: JSON.stringify(config) !== JSON.stringify(input),
  };
};
