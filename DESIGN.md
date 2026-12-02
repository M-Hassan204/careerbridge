---
name: Career Bridge
description: Arabic-first career workflows with clear, moderated opportunity and application states.
colors:
  primary: "#17364D"
  secondary: "#087E83"
  secondary-deep: "#05666B"
  tertiary: "#DCEFE8"
  paper: "#F5F6F2"
  ink: "#1D2B32"
  muted: "#52676D"
  line: "#D5E0DC"
  soft-line: "#E8EEEB"
  white: "#FFFFFF"
  review-amber: "#8A5200"
  error-red: "#A83232"
  success-green: "#17664D"
typography:
  display:
    fontFamily: "IBM Plex Sans Arabic, Tahoma, sans-serif"
    fontSize: "clamp(34px, 5vw, 54px)"
    fontWeight: 700
    lineHeight: 1.22
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "IBM Plex Sans Arabic, Tahoma, sans-serif"
    fontSize: "clamp(29px, 3.7vw, 40px)"
    fontWeight: 700
    lineHeight: 1.22
    letterSpacing: "-0.025em"
  title:
    fontFamily: "IBM Plex Sans Arabic, Tahoma, sans-serif"
    fontSize: "23px"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "IBM Plex Sans Arabic, Tahoma, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "IBM Plex Sans Arabic, Tahoma, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  tag: "5px"
  control: "7px"
  notice: "8px"
  route: "11px"
  surface: "12px"
  hero: "14px"
components:
  button-primary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.white}"
    rounded: "{rounded.control}"
    padding: "9px 16px"
    height: "42px"
    typography: "{typography.label}"
  button-primary-hover:
    backgroundColor: "{colors.secondary-deep}"
    textColor: "{colors.white}"
  button-secondary:
    backgroundColor: "#EDF6F2"
    textColor: "#124D4E"
    rounded: "{rounded.control}"
    padding: "9px 16px"
    height: "42px"
    typography: "{typography.label}"
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "9px 12px"
    height: "44px"
    typography: "{typography.body}"
  navigation:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
    height: "76px"
  route-steps:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.ink}"
    rounded: "{rounded.route}"
    padding: "19px 22px"
  search-panel:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
    padding: "21px"
  job-row:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    padding: "23px 5px"
  status-chip:
    backgroundColor: "#F7F8F7"
    textColor: "#42565A"
    rounded: "{rounded.tag}"
    padding: "4px 9px"
    height: "27px"
  empty-state:
    backgroundColor: "#FBFCFA"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
    padding: "30px"
---

# Design System: Career Bridge

This design specification describes the implemented UI conventions. The live tokens, responsive breakpoints, and reduced-motion rules are maintained in `frontend/src/styles.css`; feature-specific variations may use additional local CSS rules.

## Overview

**Creative North Star: "The Tracked Path"**

Career Bridge makes the next useful step visible while people complete real career tasks. Navy gives the interface a steady frame; teal identifies actions and the path through a workflow; mint marks progress without turning it into a promise. The same Arabic-first type voice and status language carry across candidate, recruiter, university, and administrator screens.

Working screens keep the page light and readable. Forms use familiar labels and controls, information sits in ordered rows, and panels appear where a task needs a clear boundary. Depth is restrained, text carries status alongside color, and responsive layouts preserve the task sequence on narrow screens.

**Key Characteristics:**
- Arabic-first RTL hierarchy set in locally packaged IBM Plex Sans Arabic.
- Deep navy structure, teal action, pale mint progress, and quiet paper surfaces.
- Clear labels and complete information units instead of color-only states or invented data.
- Responsive forms and route marks that keep the working order legible.

## Colors

The palette reserves its strongest contrast for navigation, headings, and actions, while muted neutrals keep dense task screens readable.

### Primary
- **Deep Career Navy:** anchors the main navigation, primary headings, and key text.

### Secondary
- **Bridge Teal:** marks primary actions, focus, active links, and path nodes.
- **Deep Teal:** gives hovered actions and text links a readable darker state.

### Tertiary
- **Progress Mint:** carries the route background, completion cues, and calm informational surfaces.
- **Review Amber:** marks a meaningful pending or review state.

### Neutral
- **Paper:** the page ground; it keeps long work sessions light.
- **Graphite Ink:** the principal text color.
- **Quiet Slate:** secondary copy, field hints, and metadata.
- **Boundary Green-Gray:** divides content and defines input and panel edges.
- **Soft Boundary:** separates grouped form content without heavy rules.
- **White:** the control and panel surface.

**The Signal Has a Job Rule.** Teal identifies an action or active path; mint carries progress; amber is reserved for review. Keep each role consistent across screens.

## Typography

**Display Font:** IBM Plex Sans Arabic, with Tahoma and sans-serif fallbacks.  
**Body Font:** IBM Plex Sans Arabic, with Tahoma and sans-serif fallbacks.  
**Label Font:** IBM Plex Sans Arabic, with Tahoma and sans-serif fallbacks.

**Character:** One locally packaged Arabic-capable family gives the interface a coherent voice. Size, weight, and line height—not decorative type changes—separate page titles, section headings, form labels, and metadata.

### Hierarchy
- **Display** (700, clamp from 34px to 54px, line-height 1.22): the home hero headline.
- **Headline** (700, clamp from 29px to 40px, line-height 1.22): page titles.
- **Title** (600, 23px, line-height 1.35): section headings.
- **Body** (400, 16px, line-height 1.65): standard descriptions and form content.
- **Label** (600, 14px): field labels, action labels, and navigation.

**The Arabic One-Voice Rule.** Keep the same family across controls and content; let the observed scale and weight create hierarchy.

## Layout

Desktop content is centered in a 1160px maximum-width region with 26px page gutters; the header has its own 1220px maximum width. The rhythm separates page titles, the career route, controls, and results, while form fields use compact gaps so labels stay close to their controls. Search results are complete horizontal rows on wide screens. At 950px the shell tightens; at 760px navigation and forms switch to a compact layout, search fields settle in two columns, and the route scrolls inside its own track. At 480px page gutters shrink to 14px, search fields stack in one column, and titles step down. The document itself stays within the viewport.

**The Local Scroll Rule.** Only the four-step route scrolls horizontally on narrow screens; the page and its controls remain within the viewport.

## Elevation & Depth

The system uses thin green-gray boundaries as its primary way to define panels and fields. Soft shadows are present on the navigation and selected elevated surfaces; the route, job-search form, and empty state rely on their fills and borders instead. The shared soft shadow is offset downward and blurred, while the header uses a smaller shadow so it stays distinct from the page.

### Shadow Vocabulary
- **Panel shadow**: 0 8px 22px rgb(23 54 77 / 8%), used on selected panels that need separation from the page.
- **Header shadow**: 0 2px 14px rgb(17 42 60 / 12%), used beneath the navy navigation.

**The Single Boundary Rule.** The job-search form uses a border without a shadow; do not stack both treatments on that panel.

## Shapes

Controls and buttons use gently rounded 7px corners; tags are tighter at 5px, notices use 8px, the route uses 11px, and larger working surfaces use 12px. The home hero is the broadest shape at 14px. Thin borders define control edges; dashed borders distinguish empty states. Content stays inside rounded boundaries; straight dividing rules carry long lists without enclosing every row.

## Components

### Buttons
The primary button is the clearest next action; the secondary button supports a lower-emphasis action. Both use 7px corners, a 42px minimum height, and compact horizontal padding. Primary actions use teal with white text and darken on hover. Secondary actions use a pale teal surface, dark teal text, and a visible border. Disabled controls reduce opacity and retain their label. Keyboard focus uses a 3px teal outline with a 3px offset.

### Inputs and Fields
A field keeps its label above the control and groups any hint or validation message directly beside it. Inputs and selects use a white surface, 1px boundary, 7px corners, and a minimum height of 44px. Focus changes the border to teal and adds a subtle 3px tinted ring; placeholder text stays readable.

### Navigation
The navy shell holds the brand, role-aware links, and account actions. Active links use a mint underline; the mobile menu collapses at 760px and exposes its open state to assistive technology.

### Cards and Containers
The job-search panel is flat with a white surface, thin boundary, and 12px corners. Opportunity rows use dividing rules rather than individual raised cards, keeping employer, title, location, type, closing date, and salary together. Empty states use a dashed boundary and a short recovery action; status badges combine a readable label, a small dot, and a state tint.

### Signature Component: Career Route
The four-step route uses a mint track, numbered circular nodes, and fine connectors. Its labels name profile, skills, application, and status; on narrow screens the route scrolls inside the track instead of widening the page.

## Do's and Don'ts

### Do:
- **Do** use navy for the shared shell and teal for actions, focus, and active path marks.
- **Do** keep status text visible with its color and dot so state does not depend on color alone.
- **Do** preserve RTL ordering, use two filter columns at 760px, and stack them at 480px.
- **Do** keep labels, fields, hints, and errors grouped in one compact field unit.

### Don't:
- **Don't** add a shadow to the bordered job-search panel.
- **Don't** use color alone to communicate a review, application, or approval state.
- **Don't** use a second type family to create emphasis when the existing hierarchy is carried by IBM Plex Sans Arabic.
