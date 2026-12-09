-- IntelliShelf Complete Verified Book Covers & ISBN Resolution (Idempotent Update)
-- Updates newly resolved covers and replaces verified scanned interior-page covers.

update public.books set cover_url = 'https://books.google.com/books/content?vid=isbn:9781927356388&printsec=frontcover&img=1&zoom=1', isbn = coalesce('9781927356388', isbn) where legacy_code = 'book-023';
update public.books set cover_url = 'https://covers.openlibrary.org/b/id/10617856-M.jpg?default=false', isbn = coalesce('9781292023946', isbn) where legacy_code = 'book-027';
update public.books set cover_url = 'https://covers.openlibrary.org/b/id/6463752-M.jpg?default=false', isbn = coalesce('9781593272203', isbn) where legacy_code = 'book-035';
update public.books set cover_url = 'https://is1-ssl.mzstatic.com/image/thumb/Publication116/v4/a1/f3/f0/a1f3f09d-2409-c060-2631-d92a842b1fc7/9780132808187_marketingimage.jpg/400x400bb.jpg', isbn = coalesce('9780132808187', isbn) where legacy_code = 'book-045';
update public.books set cover_url = 'https://covers.openlibrary.org/b/isbn/9780134610993-M.jpg?default=false', isbn = coalesce('9780134610993', isbn) where legacy_code = 'book-049';
update public.books set cover_url = 'https://covers.openlibrary.org/b/id/1984286-M.jpg?default=false', isbn = coalesce('9781593270070', isbn) where legacy_code = 'book-065';
update public.books set cover_url = 'https://is1-ssl.mzstatic.com/image/thumb/Publication116/v4/7a/95/2f/7a952f5b-a98c-a562-5678-95f6e9b5b8ff/9781098138677.jpg/400x400bb.jpg', isbn = coalesce('9781098138677', isbn) where legacy_code = 'book-084';
update public.books set cover_url = 'https://covers.openlibrary.org/b/id/12401603-M.jpg?default=false', isbn = coalesce('9780133489903', isbn) where legacy_code = 'book-090';
update public.books set cover_url = 'https://covers.openlibrary.org/b/id/10007224-M.jpg?default=false', isbn = coalesce('9780465072996', isbn) where legacy_code = 'book-099';
