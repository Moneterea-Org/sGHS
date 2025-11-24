import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "sGHS",
  version: packageJson.version,
  copyright: `© ${currentYear}, Stable Ghana Cedis.`,
  meta: {
    title: "sGHS - Stable Ghana Cedis",
    description:
      "sGHS is a stablecoin pegged to the US dollar. It is a digital representation of the Ghana Cedis that is stable and backed by the Ghana Cedis.",
  },
};
