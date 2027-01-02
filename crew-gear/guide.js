'use strict';
const printSheet = document.getElementById('print-sheet');
if (typeof window.print === 'function') {
  printSheet.addEventListener('click', () => window.print());
  printSheet.hidden = false;
}
