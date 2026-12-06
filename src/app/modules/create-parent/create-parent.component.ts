import { AsyncPipe, Location } from "@angular/common";
import { MatSelectModule } from "@angular/material/select";
import { Component, DestroyRef, OnInit } from "@angular/core";
import { StudentService } from "app/shared/sevices/student.service";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatOptionModule } from "@angular/material/core";
import { MatError, MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { ParentService } from "app/shared/sevices/parent.service";
import { ModalService } from "app/shared/sevices/modal.service";
import {
  ToastService,
} from "app/shared/sevices/toasts.service";
import { finalize, Observable } from "rxjs";
import { ActivatedRoute, Router } from "@angular/router";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { StudentDTO } from "../models/student.dto";

@Component({
  selector: "app-create-parent",
  standalone: true,
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    MatError,
    AsyncPipe,
    MatSelectModule,
    MatOptionModule,
  ],
  templateUrl: "./create-parent.component.html",
  styleUrl: "./create-parent.component.scss",
})
export class CreateParentComponent implements OnInit {
  createParentForm: FormGroup;
  parentId: string | null = null;

  get isEditMode(): boolean {
    return this.parentId !== null;
  }
  public _students$!: Observable<StudentDTO[]>;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private destroyRef: DestroyRef,
    private parentService: ParentService,
    private fb: FormBuilder,
    private toastService: ToastService,
    private modalService: ModalService,
    private location: Location,
    private studentService: StudentService,
  ) {
    this.createParentForm = this.fb.group({
      firstName: ["", Validators.required],
      lastName: ["", Validators.required],
      email: ["", [Validators.required, Validators.email]],
      password: ["", Validators.required],
      phoneNumber: [""],
      studentIds: [[]],
    });
  }
  ngOnInit(): void {
    this._students$ = this.studentService.students$;
    this.studentService.getStudents([]);
    this.parentId = this.route.snapshot.paramMap.get("id");
    if (this.isEditMode) {
      this.createParentForm.removeControl("password");
      this.loadParent();
    }
  }

  loadParent(): void {
    this.createParentForm.disable();
    this.parentService.getParentById(this.parentId!)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (parent) => {
          this.createParentForm.reset({
            firstName: parent.firstName,
            lastName: parent.lastName,
            email: parent.email,
            phoneNumber: parent.phoneNumber ?? "",
            studentIds: (parent.children ?? []).map(child => child.id),
          });
          this.createParentForm.enable();
        },
        error: (error) => {
          this.toastService.error({
            title: "Error",
            message: error?.error?.Message || "Failed to load parent.",
          });
        },
      });
  }

  submit(): void {
    if (this.createParentForm.invalid) {
      this.createParentForm.markAllAsTouched();
      return;
    }

    const { studentIds, phoneNumber, ...rest } = this.createParentForm.value;
    const parent = {
      ...rest,
      phoneNumber: phoneNumber || null,
      studentIds: studentIds || [],
    };
    const request = this.isEditMode
      ? this.parentService.updateParent(this.parentId!, parent)
      : this.parentService.createParent(parent);

    this.createParentForm.disable();
    request.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        this.createParentForm.enable();
      }),
    ).subscribe({
      next: () => {
        this.toastService.success({
          title: "Success",
          message: this.isEditMode ? "Parent updated successfully" : "Parent created successfully",
        });
        if (this.isEditMode) {
          this.router.navigate(["/parents-list"]);
        } else {
          this.location.back();
        }
      },
      error: (error) => this.toastService.error({
        title: "Error",
        message: error?.error?.Message || "Failed to save parent.",
      }),
    });
  }
  cancel(): void {
    this.modalService
      .confirmLosingChanges(this.createParentForm, () => {
        if (this.isEditMode) {
          this.router.navigate(["/parents-list"]);
        } else {
          this.location.back();
        }
      })
      .subscribe();
  }
}
