import fs from 'fs';
import pdfParse from 'pdf-parse';

const buf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
pdfParse(buf).then(data => console.log(data.text)).catch(e => console.error('Error:', e.message));
