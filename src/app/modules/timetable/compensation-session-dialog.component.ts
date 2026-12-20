import { Component, DestroyRef, inject, OnInit } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { DateTime } from "luxon";
import { finalize } from "rxjs";
import { InstructorService } from "app/shared/sevices/instructor.service";
import { SessionService } from "app/shared/sevices/session.service";
import { ToastService } from "app/shared/sevices/toasts.service";
import { StudentDTO } from "../models/student.dto";
import { SessionDuration } from "../models/session.dto";

@Component({
  selector: "app-compensation-session-dialog",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: "./compensation-session-dialog.component.html",
})
export class CompensationSessionDialogComponent implements OnInit {
  private data = inject<{ instructorId: string }>(MAT_DIALOG_DATA);
  private dialogRef = inject(
    MatDialogRef<CompensationSessionDialogComponent, boolean>,
  );
  private instructorService = inject(InstructorService);
  private sessionService = inject(SessionService);
  private toastService = inject(ToastService);
  private destroyRef = inject(DestroyRef);
  readonly durations = Object.values(SessionDuration).filter(
    (value): value is number => typeof value === "number",
  );
  readonly form = new FormGroup({
    studentId: new FormControl("", {
      nonNullable: true,
      validators: [Validators.required],
    }),
    date: new FormControl("", {
      nonNullable: true,
      validators: [Validators.required],
    }),
    time: new FormControl("", {
      nonNullable: true,
      validators: [Validators.required],
    }),
    duration: new FormControl(SessionDuration.ThirtyMinutes, {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });
  students: StudentDTO[] = [];

  ngOnInit(): void {
    this.loadStudents();
  }

  loadStudents(): void {
    this.instructorService
      .GetInstructorStudents(this.data.instructorId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (students: StudentDTO[]) => (this.students = students ?? []),
        error: () => {
          this.toastService.error({
            title: "Error loading students",
            message:
              "Unable to load the list of students. Please try again later.",
          });
        },
      });
  }

  save(): void {
    if (this.dialogRef.disableClose) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { studentId, date, time, duration } = this.form.getRawValue();
    const selected = DateTime.fromISO(`${date}T${time}`);
    if (
      !selected.isValid ||
      selected.toFormat("yyyy-MM-dd'T'HH:mm") !== `${date}T${time}` ||
      selected.toMillis() <= Date.now()
    ) {
      this.toastService.error({
        title: "Invalid date and time",
        message: "Please select a valid future date and time in your timezone.",
      });
      return;
    }
    if (!this.students.some((student) => student.id === studentId)) {
      this.toastService.error({
        title: "Invalid student",
        message: "Please select a valid student.",
      });
      return;
    }
    this.dialogRef.disableClose = true;
    this.sessionService
      .createCompensationUpcomingSession({
        studentId,
        instructorId: this.data.instructorId,
        sessionDateTime: selected.toUTC().toISO()!,
        duration,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.dialogRef.disableClose = false;
        }),
      )
      .subscribe({
        next: (session) => {
          // The API returns an empty DTO when the instructor has no Zoom user.
          if (!session?.zoomMeetingId) {
            this.toastService.error({
              title: "Session not created",
              message: "The session was not created. Please ask your supervisor to check your Zoom setup.",
            });
            return;
          }
          this.toastService.success({
            title: "Session created",
            message: "The compensation session has been added.",
          });
          this.dialogRef.close(true);
        },
        error: (error) => {
          this.toastService.error({
            title: "Error creating session",
            message:
              error.error?.Message ||
              error.error?.message ||
              "Unable to create the compensation session. Please try again.",
          });
        },
      });
  }
}
