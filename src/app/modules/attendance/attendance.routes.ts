import { Routes } from "@angular/router";
import { AttendanceComponent } from "./attendance.component";

export default [
  {
    path: "",
    component: AttendanceComponent,
  },
  {
    path: ":id/:role",
    component: AttendanceComponent,
  },
] as Routes;
