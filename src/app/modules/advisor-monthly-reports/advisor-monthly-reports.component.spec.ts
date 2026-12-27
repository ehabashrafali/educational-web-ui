import { ComponentFixture, TestBed } from "@angular/core/testing";

import { AdvisorMonthlyReportsComponent } from "./advisor-monthly-reports.component";

describe("AdvisorMonthlyReportsComponent", () => {
  let component: AdvisorMonthlyReportsComponent;
  let fixture: ComponentFixture<AdvisorMonthlyReportsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdvisorMonthlyReportsComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AdvisorMonthlyReportsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
