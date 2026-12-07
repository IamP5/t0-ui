// ui-sdk announces through two live regions, a `status` and an `alert`, that it appends to the body
// the first time a part prepares or sends an announcement. Nothing removes them: they outlive the
// fixture, the test and the spec file, because `ng test registry` runs the files of one worker in
// one document. Left there, they give a later test a second `alert` and `status`, and they sit
// before the host of the next mount but after the host of the first.
//
// ui-sdk makes new regions when the old ones are gone, so removing them loses no announcement.

/** Removes the live regions ui-sdk added to the page. A part never renders one itself. */
export function removeAnnouncers(doc: Document = document): void {
  for (const announcer of doc.querySelectorAll('body > [data-ui-sdk-announcer]')) announcer.remove();
}
