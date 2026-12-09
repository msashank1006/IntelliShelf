# Data Model Specification

Core TypeScript interfaces live in `src/types/library.ts`:

- `Book`: Title-level bibliographic record (`id`, `title`, `author`, `subject`, `difficulty`, `topics`, `callNumber`, optional verified `edition`/`publisher`/`publicationYear`/`isbn`).
- `BookCopy`: Individual physical copy (`id`, `bookId`, `accessionNumber`, `floorId`, `sectionId`, `rackId`, `shelfNumber`, `status`, `condition`, `qrCodeValue`).
- `LibraryLayout`: Floors (`LibraryFloor`), sections (`LibrarySection`), racks (`Rack` + `Shelf[]`), architectural fixtures (`LibraryFixture`), and navigation graph (`NavigationNode[]`, `NavigationEdge[]`).
- `NavigationRoute` & `NavigationStep`: Computed A* output with distance, estimated seconds, and step-by-step instructions.
- `Student`, `Reservation`, `BorrowingTransaction`, `Notification`, `ReadingList`, `LibrarySettings`, `AssistantMessage`.
