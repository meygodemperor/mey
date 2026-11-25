import * as yaml from "js-yaml";

export function parseYaml<T = unknown>(text: string): T {
  return yaml.load(text) as T;
}

export function toYaml(data: unknown): string {
  return yaml.dump(data, {
    indent: 2,
    lineWidth: 120,
    noRefs: true,
    sortKeys: false,
  });
}

export function isValidYaml(text: string): boolean {
  try {
    yaml.load(text);
    return true;
  } catch {
    return false;
  }
}
