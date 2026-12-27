import { CommonModule } from "@angular/common";
import { Component, DestroyRef, OnInit, inject } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormsModule } from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatIconModule } from "@angular/material/icon";
import { MatTableModule } from "@angular/material/table";
import {
  catchError,
  exhaustMap,
  of,
  Subject,
  startWith,
  merge,
  timer,
} from "rxjs";
import { SessionService } from "app/shared/sevices/session.service";
import { UpcomingSessionsDto } from "../models/upcoming-sessions.dto";
import { ToastService } from "app/shared/sevices/toasts.service";

@Component({
  selector: "app-live-sessions",
  host: { class: "flex w-full min-w-0 flex-auto" },
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    MatTableModule,
  ],
  templateUrl: "./live-sessions.component.html",
  styleUrl: "./live-sessions.component.scss",
})
export class LiveSessionsComponent implements OnInit {
  constructor(public toast: ToastService) {}
  private readonly service = inject(SessionService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refreshRequests = new Subject<void>();
  sessions: UpcomingSessionsDto[] = [];
  search = "";
  instructorId = "";
  displayedColumns = ["Time", "InstructorName", "StudentName", "Actions"];

  ngOnInit(): void {
    merge(this.refreshRequests, timer(60_000, 60_000))
      .pipe(
        startWith(undefined),
        exhaustMap(() => {
          return this.service.getLiveSessions().pipe(
            catchError(() => {
              this.toast.error({
                title: "Failed to load live sessions",
                message:
                  "There was an error while loading the live sessions. Please try again later.",
              });
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((sessions) => {
        if (sessions === null) return;
        this.sessions = sessions;
      });
  }

  get instructors(): { id: string; name: string }[] {
    return Array.from(
      new Map(
        this.sessions.map((s) => [
          s.instructorId,
          { id: s.instructorId, name: s.instructorName },
        ]),
      ).values(),
    ).sort((a, b) => a.name.localeCompare(b.name));
  }
  get filteredSessions(): UpcomingSessionsDto[] {
    const query = this.search.trim().toLocaleLowerCase();
    return this.sessions
      .filter(
        (s) =>
          (!this.instructorId || s.instructorId === this.instructorId) &&
          (!query ||
            `${s.instructorName} ${s.studentName}`
              .toLocaleLowerCase()
              .includes(query)),
      )
      .sort(
        (a, b) =>
          new Date(a.sessionDateTime).getTime() -
          new Date(b.sessionDateTime).getTime(),
      );
  }
  joinUrl(session: UpcomingSessionsDto): string | null {
    if (session.canceled != null || session.isPendingReschedule) return null;
    try {
      const url = new URL(session.zoomMeeting);
      return url.protocol === "https:" ? url.href : null;
    } catch {
      return null;
    }
  }
  refresh(): void {
    this.refreshRequests.next();
  }
}
