-- Receipts are small photos or PDFs: cap size at 5 MB and restrict file types.
update storage.buckets
   set file_size_limit = 5242880,
       allowed_mime_types = array['image/jpeg','application/pdf']
 where id = 'receipts';
