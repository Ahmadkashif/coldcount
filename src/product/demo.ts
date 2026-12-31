import { voyage } from "../engine/voyage.ts";
import { findSchedule } from "../engine/rules.ts";

const t = (iso: string) => Date.parse(`${iso}Z`) / 60000;
/** The made-up container on the website: mandarins, one warm afternoon on day 7, docks on day 20. */
export const demo = {
  schedule: findSchedule("T107-a")!, loaded: t("2026-09-01T06:00"), arrival: t("2026-09-21T08:00"),
  readings: voyage({ start: t("2026-09-01T06:00"), hours: 482, base: [0.4, 0.6, 0.9], warm: [{ probe: 2, at: 156, hours: 13, by: 1.05 }] }),
};

const from = t("2026-09-01T06:00");
/** The same trip without the warm afternoon, but the logger was silent for four hours on day 9. */
export const quiet = { schedule: demo.schedule, loaded: from, arrival: t("2026-09-19T14:00"), readings: voyage({ start: from, hours: 300, base: [0.3, 0.5, 0.7], gaps: [{ at: 205, hours: 4 }] }) };

/** Three files as carriers and loggers write them. The home page reads them with the same reader the product uses. */
export const scraps: { from: string; text: string }[] = [
  { from: "Comma file, °C", text: "Date,Time,Setpoint,USDA1 (°C),USDA2 (°C),USDA3 (°C)\n2026-09-08,14:00,-0.5,0.4,0.6,1.2\n2026-09-08,15:00,-0.5,0.4,0.6,1.4\n2026-09-08,16:00,-0.5,0.5,0.7,1.7" },
  { from: "Spanish, decimal comma, day first", text: "Fecha;Hora;Retorno;Pulpa 1 °C;Pulpa 2 °C;Pulpa 3 °C\n28/09/2026;22:00;0,3;0,4;0,6;0,9\n28/09/2026;23:00;0,3;0,4;0,6;0,9\n29/09/2026;00:00;0,2;0,5;0,6;0,8" },
  { from: "Printed for paper, °F", text: "COLD TREATMENT REPORT      CSQU3054383\nDate  Sep 14, 2026\nTime    Probe 1    Probe 2    Probe 3    deg F\n04:00    32.9    33.1    33.6\n05:00    32.9    33.2    33.6\n06:00    33.0    33.1    33.7" },
];
