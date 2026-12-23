import { TestBed } from "@angular/core/testing";
import { MAT_DIALOG_DATA, MatDialogRef } from "@angular/material/dialog";
import { DateTime } from "luxon";
import { of, Subject, throwError } from "rxjs";
import { InstructorService } from "app/shared/sevices/instructor.service";
import { SessionService } from "app/shared/sevices/session.service";
import { ToastService } from "app/shared/sevices/toasts.service";
import { SessionDuration } from "../models/session.dto";
import { UpComingSessionDialogComponent } from "./up-coming-session-dialog.component";

describe("UpComingSessionDialogComponent", () => {
  let component: UpComingSessionDialogComponent;
  let create: jasmine.Spy;
  let close: jasmine.Spy;
  let success: jasmine.Spy;
  let errorToast: jasmine.Spy;
  beforeEach(() => {
    create = jasmine.createSpy().and.returnValue(of({ zoomMeetingId: 123 }));
    close = jasmine.createSpy();
    success = jasmine.createSpy();
    errorToast = jasmine.createSpy();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: { instructorId: "instructor-1", isCompensation: true },
        },
        { provide: MatDialogRef, useValue: { close, disableClose: false } },
        {
          provide: InstructorService,
          useValue: {
            GetInstructorStudents: () =>
              of([{ id: "student-1", fullName: "Student" }]),
          },
        },
        {
          provide: SessionService,
          useValue: { createUpcomingSession: create },
        },
        { provide: ToastService, useValue: { success, error: errorToast } },
      ],
    });
    component = TestBed.runInInjectionContext(
      () => new UpComingSessionDialogComponent(),
    );
    component.ngOnInit();
    const future = DateTime.local().plus({ days: 1 });
    component.form.setValue({
      instructorId: "instructor-1",
      studentId: "student-1",
      date: future.toISODate()!,
      time: "15:30",
      duration: SessionDuration.ThirtyMinutes,
    });
  });

  it("submits the instructor, selected student, duration and UTC time", () => {
    component.save();
    expect(create).toHaveBeenCalledOnceWith({
      instructorId: "instructor-1",
      studentId: "student-1",
      duration: 30,
      sessionDateTime: DateTime.fromISO(
        `${component.form.controls.date.value}T15:30`,
      )
        .toUTC()
        .toISO(),
    }, true);
    expect(close).toHaveBeenCalledWith(true);
  });

  it("passes false for make-up sessions", () => {
    component.data.isCompensation = false;
    component.save();
    expect(create).toHaveBeenCalledWith(jasmine.any(Object), false);
  });

  it("clears the selected student when the instructor changes", () => {
    component.form.controls.instructorId.setValue("instructor-2");
    expect(component.form.controls.studentId.value).toBe("");
    component.save();
    expect(create).not.toHaveBeenCalled();
  });

  it("rejects past dates", () => {
    component.form.controls.date.setValue("2020-01-01");
    component.save();
    expect(create).not.toHaveBeenCalled();
    expect(errorToast).toHaveBeenCalled();
  });

  it("prevents duplicate submissions while saving", () => {
    create.and.returnValue(new Subject());
    component.save();
    component.save();
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("keeps the form open and displays API errors", () => {
    create.and.returnValue(
      throwError(() => ({ error: { Message: "Session already exists" } })),
    );
    component.save();
    expect(errorToast).toHaveBeenCalledWith(jasmine.objectContaining({ message: "Session already exists" }));
    expect(close).not.toHaveBeenCalled();
  });

  it("does not report success for an empty API result", () => {
    create.and.returnValue(of({}));
    component.save();
    expect(success).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
  });
});
