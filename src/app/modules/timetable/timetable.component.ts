import { AsyncPipe, DatePipe } from "@angular/common";
import { Component, OnDestroy, OnInit } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { MatButtonModule } from "@angular/material/button";
import { provideNativeDateAdapter } from "@angular/material/core";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatDialog, MatDialogModule } from "@angular/material/dialog";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { FuseCardComponent } from "@fuse/components/card";
import { UserService } from "app/core/user/user.service";
import { Role } from "app/core/user/user.types";
import { SessionService } from "app/shared/sevices/session.service";
import { MatTooltipModule } from "@angular/material/tooltip";
import {
  showToastOnSuccess,
  ToastService,
} from "app/shared/sevices/toasts.service";
import {
  catchError,
  EMPTY,
  filter,
  map,
  Observable,
  of,
  startWith,
  Subject,
  switchMap,
  takeUntil,
  tap,
} from "rxjs";

import { UpcomingSessionsDto } from "../models/upcoming-sessions.dto";
import { PipesModule } from "../pipes.module";
import { ScheduleSessionDialogComponent } from "./schedule-session-dialog.component";
import { UpComingSessionDialogComponent } from "../up-coming-session-dialog/up-coming-session-dialog.component";

@Component({
  selector: "app-timetable",
  standalone: true,
  imports: [
    MatDialogModule,
    FuseCardComponent,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatDatepickerModule,
    AsyncPipe,
    DatePipe,
    PipesModule,
    MatTooltipModule,
  ],
  templateUrl: "./timetable.component.html",
  styleUrl: "./timetable.component.scss",
  providers: [provideNativeDateAdapter()],
})
export class TimetableComponent implements OnInit, OnDestroy {
  instructorId?: string;
  userId?: string;
  userRole?: Role;

  sessions$!: Observable<UpcomingSessionsDto[]>;
  now = Date.now();

  private readonly destroy$ = new Subject<void>();
  private readonly refreshSessions$ = new Subject<void>();

  private dialogRef?: ReturnType<MatDialog["open"]>;
  private nowTimer?: ReturnType<typeof setInterval>;

  constructor(
    private dialog: MatDialog,
    private userService: UserService,
    private sessionService: SessionService,
    private toastService: ToastService,
    private route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    this.nowTimer = setInterval(() => {
      this.now = Date.now();
    }, 1_000);

    const childId = this.route.snapshot.paramMap.get("id");
    const role = this.route.snapshot.paramMap.get("role");

    this.sessions$ = this.userService.user$.pipe(
      filter((user): user is NonNullable<typeof user> => !!user),
      switchMap((user) => {
        this.instructorId = user.role === Role.Instructor ? user.id : undefined;
        this.userId = childId ?? user.id;
        this.userRole = role ? (role as Role) : childId ? Role.Student : user.role;

        if (!this.userId || this.userRole == null) {
          return of<UpcomingSessionsDto[]>([]);
        }

        const userId = this.userId;
        const userRole = this.userRole;

        return this.refreshSessions$.pipe(
          startWith(undefined),
          switchMap(() =>
            this.sessionService.getTimeTable(userId, userRole).pipe(
              map((sessions) => {
                // Keep all of yesterday's sessions in the viewer's local time.
                const yesterday = new Date();
                yesterday.setHours(0, 0, 0, 0);
                yesterday.setDate(yesterday.getDate() - 1);
                const expiry = yesterday.getTime();

                return (sessions ?? []).filter(
                  (session) =>
                    session.canceled == null &&
                    (session.isPendingReschedule ||
                      new Date(session.sessionDateTime).getTime() >= expiry),
                );
              }),
              catchError(() => {
                this.toastService.error({
                  title: "Error",
                  message: "Failed to load sessions.",
                });

                return of<UpcomingSessionsDto[]>([]);
              }),
            ),
          ),
        );
      }),
      takeUntil(this.destroy$),
    );
  }

  joinSession(session: UpcomingSessionsDto): void {
    if (!session.zoomMeeting) {
      return;
    }

    window.open(session.zoomMeeting, "_blank", "noopener,noreferrer");
  }

  cancelSession(session: UpcomingSessionsDto): void {
    if (!this.userId || this.userRole == null) {
      return;
    }

    if (!this.isCancelEnabled(session)) {
      this.toastService.error({
        title: "Cancellation unavailable",
        message:
          this.userRole === Role.Student
            ? "Students can only cancel sessions at least two hours before their start time."
            : "Instructors can only cancel sessions at least six hours before their start time.",
        delayTime: 30000,
      });
      return;
    }

    this.sessionService
      .cancelUpCommingSession(session.zoomMeetingId, this.userRole)
      .pipe(
        showToastOnSuccess(this.toastService, {
          title: "Success",
          message:
            "The session has been canceled successfully, Please inform the supervisor.",
        }),
        tap(() => this.refreshSessions$.next()),
        catchError((error) => {
          this.toastService.error({
            title: "Error",
            message: error.error?.Message || "Failed to cancel session.",
          });

          return EMPTY;
        }),
        takeUntil(this.destroy$),
      )
      .subscribe();
  }

  isEnabled(session: UpcomingSessionsDto): boolean {
    if (session.isPendingReschedule) {
      return false;
    }
    const sessionTime = new Date(session.sessionDateTime).getTime();
    const minute = 60_000;

    const enabledFrom = sessionTime - 5 * minute;
    const enabledUntil = sessionTime + 30 * minute;

    return this.now >= enabledFrom && this.now <= enabledUntil;
  }

  isCancelEnabled(session: UpcomingSessionsDto): boolean {
    if (
      (this.userRole !== Role.Student && this.userRole !== Role.Instructor) || (this.userRole === Role.Student &&
      session.isPendingReschedule)
    )
      return false;

    else if (this.userRole === Role.Instructor && session.isPendingReschedule) return true;
    else {
    const noticeHours = this.userRole === Role.Student ? 2 : 6;
    return (
      session.canceled == null &&
      this.now <=
        new Date(session.sessionDateTime).getTime() - noticeHours * 60 * 60_000
    );
  }
  }

  isScheduleEnabled(session: UpcomingSessionsDto): boolean {
    if (this.userRole == Role.Student && session.isPendingReschedule) {
      return false;
    }
    else if (this.userRole == Role.Instructor && session.isPendingReschedule) {
      return true;
    }

    const sessionTime = new Date(session.sessionDateTime).getTime();
    const minute = 60_000;

    const enabledUntil = sessionTime - 120 * minute;
    return this.now <= enabledUntil;
  }
  isSetAsPendingEnabled(session: UpcomingSessionsDto): boolean {
    if (session.isPendingReschedule) {
      return false;
    }
    return this.userRole === Role.Instructor;

  }

  scheduleSession(session: UpcomingSessionsDto): void {
    if (this.userRole === Role.Instructor) {
      this.scheduleSessionByInstructor(session);
    }
    if (this.userRole === Role.Student) {
      this.setSessionAsPending(session);
    }
  }

  setSessionAsPending(session: UpcomingSessionsDto): void {
    this.sessionService
      .SetAsPending(session.zoomMeetingId)
      .pipe(
        showToastOnSuccess(this.toastService, {
          title: "Success",
          message:
            "The session has been set as pending reschedule successfully, Please inform the supervisor.",
        }),
        tap(() => this.refreshSessions$.next()),
        catchError((error) => {
          this.toastService.error({
            title: "Error",
            message:
              error.error?.Message ||
              "Failed to set session as pending reschedule.",
          });

          return EMPTY;
        }),
        takeUntil(this.destroy$),
      )
      .subscribe();
  }

  scheduleSessionByInstructor(session: UpcomingSessionsDto): void {
    this.dialogRef = this.dialog.open(ScheduleSessionDialogComponent, {
      width: "440px",
      maxWidth: "95vw",
      data: session,
    });

    this.dialogRef
      .afterClosed()
      .pipe(
        filter((newDateTime: string | undefined) => !!newDateTime),
        tap(() => this.refreshSessions$.next()),
        takeUntil(this.destroy$),
      )
      .subscribe();
  }

  addCompensationSession(): void {
    if (!this.instructorId) return;
    this.dialogRef = this.dialog.open(UpComingSessionDialogComponent, {
      width: "440px",
      maxWidth: "95vw",
      data: { instructorId: this.instructorId, isCompensation: true },
    });
    this.dialogRef.afterClosed().pipe(
      filter((created) => created === true),
      tap(() => this.refreshSessions$.next()),
      takeUntil(this.destroy$),
    ).subscribe();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();

    this.dialogRef?.close();
    this.refreshSessions$.complete();

    if (this.nowTimer !== undefined) {
      clearInterval(this.nowTimer);
    }
  }

  getJoinTooltip(session: UpcomingSessionsDto): string {
    if (session.isPendingReschedule) {
      return "You can join once the session has been rescheduled.";
    }

    const sessionTime = new Date(session.sessionDateTime).getTime();

    return this.now < sessionTime - 5 * 60_000
      ? "You can join starting 5 minutes before the session."
      : "The join window closed 30 minutes after the session started.";
  }

  getCancelTooltip(session: UpcomingSessionsDto): string {
    if (session.canceled != null) {
      return "This session has already been canceled.";
    }

    if (session.isPendingReschedule) {
      return "This session is pending rescheduling and cannot be canceled.";
    }

    if (this.userRole === Role.Student) {
      return "Students can cancel up to 2 hours before the session starts.";
    }

    if (this.userRole === Role.Instructor) {
      return "Instructors can cancel up to 6 hours before the session starts.";
    }

    return "Your role does not have permission to cancel sessions.";
  }

  getRescheduleTooltip(session: UpcomingSessionsDto): string {
    if (this.userRole === Role.Student && session.isPendingReschedule) {
      return "A reschedule request is already pending.";
    }

    return "Sessions can be rescheduled up to 2 hours before they start.";
  }
}
