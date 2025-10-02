// DOM Element References
const greeting = document.getElementById('greeting');
const tabFile = document.getElementById('tab-file');
const tabCode = document.getElementById('tab-code');
const viewFile = document.getElementById('view-file');
const viewCode = document.getElementById('view-code');
const htmlFileInput = document.getElementById('htmlFile');
const fileLabel = document.getElementById('file-label');
const htmlCodeInput = document.getElementById('htmlCode');
const filenameInput = document.getElementById('filename');
const pageSizeSelect = document.getElementById('pageSize');
const orientationSelect = document.getElementById('orientation');
const convertBtn = document.getElementById('convertBtn');
const loadingOverlay = document.getElementById('loadingOverlay');
const messageBox = document.getElementById('messageBox');

// Preview Modal Elements
const previewModal = document.getElementById('previewModal');
const previewFilename = document.getElementById('previewFilename');
const previewFrame = document.getElementById('previewFrame');
const downloadBtn = document.getElementById('downloadBtn');
const closePreviewBtn = document.getElementById('closePreviewBtn');

// State variables
let currentTab = 'file';
let fileContent = '';
let htmlContentForPdf = '';

// --- Initial Setup ---

/**
 * Sets a dynamic greeting based on the time of day.
 */
function setGreeting() {
    const hour = new Date().getHours();
    let greetingText = 'Welcome';

    if (hour < 12) {
        greetingText = 'Good Morning';
    } else if (hour < 18) {
        greetingText = 'Good Afternoon';
    } else {
        greetingText = 'Good Evening';
    }
    greeting.textContent = `${greetingText}, Master Naveen`;
}

// Set the greeting when the page loads
document.addEventListener('DOMContentLoaded', setGreeting);


// --- Event Listeners ---

tabFile.addEventListener('click', () => switchTab('file'));
tabCode.addEventListener('click', () => switchTab('code'));

htmlFileInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            fileContent = e.target.result;
            fileLabel.textContent = `File loaded: ${file.name}`;
            fileLabel.classList.add('text-green-600', 'font-semibold');
        };
        reader.readAsText(file);
    }
});

convertBtn.addEventListener('click', showPreview);
downloadBtn.addEventListener('click', generateAndDownloadPdf);
closePreviewBtn.addEventListener('click', () => {
    previewModal.classList.add('hidden');
});

// --- Functions ---

/**
 * Switches the active tab and view.
 * @param {'file' | 'code'} tabName - The name of the tab to switch to.
 */
function switchTab(tabName) {
    currentTab = tabName;
    
    tabFile.classList.toggle('border-blue-600', tabName === 'file');
    tabFile.classList.toggle('text-blue-600', tabName === 'file');
    tabFile.classList.toggle('text-gray-500', tabName !== 'file');
    tabFile.classList.toggle('border-transparent', tabName !== 'file');

    tabCode.classList.toggle('border-blue-600', tabName === 'code');
    tabCode.classList.toggle('text-blue-600', tabName === 'code');
    tabCode.classList.toggle('text-gray-500', tabName !== 'code');
    tabCode.classList.toggle('border-transparent', tabName !== 'code');
    
    viewFile.classList.toggle('hidden', tabName !== 'file');
    viewCode.classList.toggle('hidden', tabName === 'file');
}

/**
 * Displays a message to the user.
 * @param {string} message - The message content.
 * @param {'success' | 'error'} type - The type of message.
 */
function showMessage(message, type) {
    messageBox.textContent = message;
    messageBox.classList.remove('hidden', 'bg-green-100', 'text-green-800', 'bg-red-100', 'text-red-800');
    if (type === 'success') {
        messageBox.classList.add('bg-green-100', 'text-green-800');
    } else {
        messageBox.classList.add('bg-red-100', 'text-red-800');
    }
    setTimeout(() => {
        messageBox.classList.add('hidden');
    }, 5000);
}

/**
 * Shows the preview modal with the HTML content.
 */
function showPreview() {
    htmlContentForPdf = currentTab === 'file' ? fileContent : htmlCodeInput.value;

    if (!htmlContentForPdf.trim()) {
        showMessage('Please upload a file or paste some HTML code first.', 'error');
        return;
    }

    previewFilename.textContent = filenameInput.value || 'document.pdf';
    previewFrame.srcdoc = htmlContentForPdf;
    previewModal.classList.remove('hidden');
}

/**
 * Main function to generate and download the PDF.
 * Renders the HTML in a hidden iframe to ensure styles are loaded,
 * and dynamically adjusts page size if 'auto' is selected.
 */
function generateAndDownloadPdf() {
    previewModal.classList.add('hidden');
    loadingOverlay.classList.remove('hidden');

    // Create a hidden iframe to render the HTML properly.
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '210mm'; // Initial width, will be measured for auto mode
    iframe.style.height = '297mm'; // Initial height
    iframe.style.left = '-9999px';
    document.body.appendChild(iframe);

    const iframeDoc = iframe.contentWindow.document;
    iframeDoc.open();
    iframeDoc.write(htmlContentForPdf);
    iframeDoc.close();

    // Wait for the iframe content (including CSS) to fully load.
    iframe.onload = async () => {
        const elementToConvert = iframe.contentWindow.document.body;
        const selectedPageSize = pageSizeSelect.value;
        
        const options = {
            margin: 10,
            filename: filenameInput.value || 'document.pdf',
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true, logging: false },
            jsPDF: { unit: 'mm', orientation: orientationSelect.value },
            pagebreak: { mode: ['css', 'legacy'] }
        };

        if (selectedPageSize === 'auto') {
            // Auto-fit logic: measure content and set PDF format to its dimensions.
            const contentWidth = elementToConvert.scrollWidth;
            const contentHeight = elementToConvert.scrollHeight;
            // Convert pixels to mm (1 inch = 25.4 mm; standard screen is 96 DPI)
            const widthInMm = (contentWidth * 25.4) / 96;
            const heightInMm = (contentHeight * 25.4) / 96;
            options.jsPDF.format = [widthInMm, heightInMm];
        } else {
            // Standard page size logic
            options.jsPDF.format = selectedPageSize;
        }

        try {
            // Generate PDF from the fully-rendered iframe content.
            await html2pdf().from(elementToConvert).set(options).save();
            showMessage('PDF generated successfully!', 'success');
        } catch (error) {
            console.error('PDF Generation Error:', error);
            showMessage('An error occurred while generating the PDF.', 'error');
        } finally {
            // Clean up: remove the iframe and hide the overlay.
            document.body.removeChild(iframe);
            loadingOverlay.classList.add('hidden');
        }
    };
}
