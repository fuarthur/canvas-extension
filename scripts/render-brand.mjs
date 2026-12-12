import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from '@playwright/test';

const icon = await readFile(new URL('../assets/planner.svg',import.meta.url),'utf8');
const browser = await chromium.launch({headless:true,channel:'chromium'});
try {
  const page = await browser.newPage();
  for (const size of [16,32,48,128]) {
    const data = await page.evaluate(async ({size,icon}) => {
      const image = new Image();
      image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(icon);
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      canvas.getContext('2d').drawImage(image,0,0,size,size);
      return canvas.toDataURL().split(',')[1];
    }, {size,icon});
    await writeFile(new URL(`../assets/planner-${size}.png`,import.meta.url),Buffer.from(data,'base64'));
  }
} finally {
  await browser.close();
}
