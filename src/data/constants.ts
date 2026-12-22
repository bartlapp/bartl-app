// SPDX-License-Identifier: Apache-2.0
export const SITE = {
  title: "Bartl",
  author: "Florian Kessler GmbH",
  url: "https://bartl.app",
  description:
    "Deliver executable application-specific operating knowledge using supported upstream procedures and independently usable operating packages.",
  github: "https://github.com/bartlapp/bartl-app",
} as const;

export const PRIMARY_NAVIGATION = [
  { path: "derivation", label: "nav.derivation" },
  { path: "spec", label: "nav.spec" },
  { path: "installation", label: "nav.installation" },
] as const;
