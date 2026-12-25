---
title: VaxKid
headline: Child vaccination records for a rural health unit
summary: VaxKid is a digital immunization platform designed to improve child vaccination coverage and reporting accuracy across a community. Health staff keep each child’s record, the vaccine stock and the barangay schedules in one place.
order: 4
pending:
  - VaxKid credits
  - VaxKid sign-off
published: false
screenshot: ../../assets/work/vaxkid-dashboard.png
screenshotAlt: The VaxKid dashboard, with counts of vaccinated and unvaccinated children and a chart for each barangay.
phoneScreenshot: ../../assets/work/vaxkid-dashboard-phone.png
phoneScreenshotAlt: The VaxKid dashboard on a phone.
factsSource: Every record in these screenshots is made up.
parts:
  - Child health records
  - Doses given and next visits
  - Vaccine stock and expiration dates
  - Barangay schedules on a calendar
  - Printed master lists
  - Health officer and midwife accounts
  - Activity log
gallery:
  - image: ../../assets/work/vaxkid-record.png
    alt: A child’s profile, with birth details above a table of vaccination visits.
    caption: A child’s record, from birth details to each visit. This child is made up.
  - image: ../../assets/work/vaxkid-stock.png
    alt: The vaccine list, with quantity, manufacture date and expiration date for each vaccine.
    caption: Vaccine stock, with quantities and expiration dates.
---

## What a health unit has to track

A child’s routine vaccines are spread over many visits. Staff need to know which doses each child has had, when the next visit is, and whether there is stock for it.

## What was built

**One record per child.** It holds birth details, the doses given, measurements from each visit, and the date of the next one.

**Stock that follows the doses.** Each vaccine has a quantity and an expiration date. Recording a dose takes it off the count, and expired vaccines aren’t offered.

**A view by barangay.** The dashboard shows how many children have been vaccinated in each barangay. Midwives work from a list of the children in the barangays assigned to them.

**Reports on paper.** Staff can print a master list as a PDF, for one barangay or all of them, with every dose marked.

VaxKid was designed for the rural health unit in Tagudin, Ilocos Sur. It is written in PHP and MySQL.
