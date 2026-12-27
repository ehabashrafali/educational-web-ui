import { Component, DestroyRef, OnInit, inject } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { BreakpointObserver } from "@angular/cdk/layout";
import { FormsModule } from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSidenavModule } from "@angular/material/sidenav";
import { catchError, map, of } from "rxjs";
import { StudentService } from "app/shared/sevices/student.service";
import {
  Grade,
  IslamicStudiesBooks,
  QuranRecitationTopic,
  QuranSurah,
  TajweedRules,
} from "../models/report.dto";
import { MonthlyReportDto } from "../models/monthly-report.dto";

interface StudentReports {
  studentId: string;
  name: string;
  instructorName: string;
  reports: MonthlyReportDto[];
}
interface ReportSection {
  title: string;
  fields: { label: string; value: string | number }[];
}

@Component({
  selector: "app-advisor-monthly-reports",
  standalone: true,
  host: { class: "flex w-full min-w-0 flex-auto" },
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSidenavModule,
  ],
  templateUrl: "./advisor-monthly-reports.component.html",
})
export class AdvisorMonthlyReportsComponent implements OnInit {
  private readonly service = inject(StudentService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly breakpoints = inject(BreakpointObserver);
  students: StudentReports[] = [];
  selected: StudentReports | null = null;
  reportSections: ReportSection[][] = [];
  search = "";
  error = "";
  wideScreen = false;

  ngOnInit(): void {
    this.breakpoints
      .observe("(min-width: 1024px)")
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => (this.wideScreen = result.matches));
    this.service
      .getCurrentMonthReports()
      .pipe(
        map((reports) => {
          const grouped = new Map<string, StudentReports>();
          for (const report of reports) {
            const student = grouped.get(report.studentId) ?? {
              studentId: report.studentId,
              name: report.studentName?.trim() || report.studentId,
              instructorName: report.instructorName?.trim() || "—",
              reports: [],
            };
            student.reports.push(report);
            grouped.set(report.studentId, student);
          }
          return Array.from(grouped.values())
            .sort((a, b) => a.name.localeCompare(b.name));
        }),
        catchError(() => {
          this.error =
            "Unable to load monthly reports. Please reopen this page to try again.";
          return of([] as StudentReports[]);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((students) => (this.students = students));
  }

  get filteredStudents(): StudentReports[] {
    const query = this.search.trim().toLocaleLowerCase();
    return this.students.filter((student) =>
      student.name.toLocaleLowerCase().includes(query),
    );
  }

  selectStudent(student: StudentReports): void {
    this.selected = student;
    this.reportSections = student.reports.map((report) =>
      this.sections(report),
    );
  }

  closeReport(): void {
    this.selected = null;
    this.reportSections = [];
  }

  private label(values: object, value: number | null | undefined): string {
    if (value == null) return "—";
    const name = values[value] as string | undefined;
    if (!name) return "—";
    return name === "Week"
      ? "Weak"
      : name.replace(/([a-z0-9])([A-Z])/g, "$1 $2");
  }

  private sections(report: MonthlyReportDto): ReportSection[] {
    return [
      {
        title: "Quran",
        fields: [
          {
            label: "Memorization",
            value: this.label(QuranSurah, report.memorization),
          },
          {
            label: "No. of Memorized Ayah",
            value: report.noOfMemorizationAyah ?? "—",
          },
          {
            label: "Memorization Grade",
            value: this.label(Grade, report.memorizationGrade),
          },
          { label: "Reading", value: this.label(QuranSurah, report.reading) },
          {
            label: "No. of Reading Ayah",
            value: report.noOfReadingAyah ?? "—",
          },
          {
            label: "Reading Grade",
            value: this.label(Grade, report.readingGrade),
          },
        ],
      },
      {
        title: "Basic Quran Recitation",
        fields: [
          {
            label: "Rules",
            value:
              report.basicQuranRecitationRules
                ?.map((rule) =>
                  this.label(QuranRecitationTopic, rule.quranRecitationTopic),
                )
                .join(", ") || "—",
          },
          {
            label: "Progress",
            value: this.label(Grade, report.basicQuranRecitationRulesProgress),
          },
        ],
      },
      {
        title: "Tajweed",
        fields: [
          {
            label: "Rules",
            value:
              report.tajweedRules
                ?.map((rule) => this.label(TajweedRules, rule.tajweedRule))
                .join(", ") || "—",
          },
          {
            label: "Progress",
            value: this.label(Grade, report.tajweedRulesProgress),
          },
          { label: "Quran Comments", value: report.quranComments || "—" },
        ],
      },
      {
        title: "Islamic Studies",
        fields: [
          {
            label: "Books",
            value:
              report.islamicStudiesBooks
                ?.map((book) => this.label(IslamicStudiesBooks, book.book))
                .join(", ") || "—",
          },
          {
            label: "Other Books",
            value: report.othersIslamicStudiesBooks || "—",
          },
          { label: "Topics", value: report.islamicStudiesTopics || "—" },
          {
            label: "Progress",
            value: this.label(Grade, report.islamicStudiesProgress),
          },
          { label: "Comments", value: report.islamicStudiesComments || "—" },
        ],
      },
    ];
  }
}
