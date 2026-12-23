// Import the editor's small UI wrapper classes. They create normal HTML
// elements while providing chainable methods such as setWidth() and onChange().
import {
	UISpan, UIRow, UIText, UIInput, UISelect, UICheckbox, UIColor, UINumber, UIButton, UIHorizontalRule, UITabbedPanel
} from './libs/ui.js';
import QRCode from '../../src/esmodqrcodegenerator.js';
import {
	QR_CODE_RENDER_SETTING_GROUPS,
	QR_CODE_TRACKING_PRESETS,
	QR_CODE_TRACKING_PRESET_SETTING_PATHS,
	getQRCodeSettingConfigKey,
	getQRCodeRenderSettingValue
} from './QRCodeRenderSettings.js';
import { getMarkerSystemState, setMarkerSystemState } from './MarkerSystemRegistry.js';
import { createProjectTitleRow } from './Sidebar.Project.js';

// These settings are shared by the sidebar controls and the QR publish command
// for the current editor session.
let trackSpecificQRCode = false;
let qrCodeInfo = '';
let includeQRCodeInPublishedApp = false;
let generatedQRCodeImageDataURL = '';
let generatedQRCodeContent = '';
const DEFAULT_QR_CODE_IMAGE_URL = new URL( '../files/ARQRCodeExportFiles/StanStateFabLab.png', import.meta.url ).toString();
// The text encoded in the default QR marker image above. If this image is
// replaced, update this value to match what the new image encodes.
const DEFAULT_QR_CODE_CONTENT = 'https://www.csustan.edu/warrior-fab-lab';

// The content of the current QR code: the last successfully generated code,
// or the default QR marker before one has been generated.
function getCurrentQRCodeContent() {

	return generatedQRCodeImageDataURL !== '' ? generatedQRCodeContent : DEFAULT_QR_CODE_CONTENT;

}

// True when the user has typed their own value into "Enter the QR Code Info".
function hasQRCodeInfoOverride() {

	return qrCodeInfo.trim() !== '';

}

// Return the value in the format expected by the publish command.
// An empty string tells the exported app to keep its default QR behavior.
// When "Enter the QR Code Info" is blank, the current QR code's content is used.
function getTrackedQRCodeData() {

	if ( !trackSpecificQRCode ) return '';

	return hasQRCodeInfoOverride() ? qrCodeInfo : getCurrentQRCodeContent();

}

async function getQRCodeImageForPublishing() {

	if ( !includeQRCodeInPublishedApp ) return undefined;

	if ( generatedQRCodeImageDataURL === '' ) {

		const response = await fetch( DEFAULT_QR_CODE_IMAGE_URL );

		if ( !response.ok ) {

			throw new Error( `Unable to fetch the default QR marker image: ${response.status} ${response.statusText}` );

		}

		return response.blob();

	}

	const separatorIndex = generatedQRCodeImageDataURL.indexOf( ',' );
	const metadata = generatedQRCodeImageDataURL.slice( 0, separatorIndex );
	const binary = atob( generatedQRCodeImageDataURL.slice( separatorIndex + 1 ) );
	const bytes = new Uint8Array( binary.length );

	for ( let index = 0; index < binary.length; index ++ ) {

		bytes[ index ] = binary.charCodeAt( index );

	}

	const mimeType = metadata.match( /^data:([^;]+)/ )?.[ 1 ] ?? 'image/png';
	return new Blob( [ bytes ], { type: mimeType } );

}

// Build the QR Code Generator panel shown in the editor sidebar.
// Sidebar.js adds the returned UI element as a tab.
function SidebarQRCodeGenerator( editor ) {

	const config = editor?.config ?? window._editor?.config;

	if ( config === undefined ) {

		throw new Error( 'The QR Code Generator requires the editor configuration.' );

	}

	// Create the outer panel. The editor's UI classes are lightweight wrappers
	// around DOM elements, and each wrapper exposes its underlying .dom node.
	const container = new UISpan();
	container.setId( 'sidebar-qr-code-generator' );
	container.setDisplay( 'block' );
	container.setWidth( '100%' );
	container.dom.style.boxSizing = 'border-box';

	const content = new UISpan();
	content.setDisplay( 'block' );
	content.setWidth( '100%' );
	content.setPaddingLeft( '14px' );
	content.setPaddingTop( '20px' );
	content.setPaddingRight( '10px' );
	content.dom.style.boxSizing = 'border-box';
	container.add( content );

	function makeInfoButton( infoText ) {

		const wrapper = document.createElement( 'span' );
		wrapper.style.position = 'relative';
		wrapper.style.display = 'inline-flex';
		wrapper.style.alignItems = 'center';

		const button = document.createElement( 'button' );
		button.type = 'button';
		button.textContent = 'i';
		button.setAttribute( 'aria-label', `Information: ${infoText}` );
		button.style.width = '16px';
		button.style.height = '16px';
		button.style.padding = '0';
		button.style.border = '1px solid currentColor';
		button.style.borderRadius = '50%';
		button.style.background = 'transparent';
		button.style.color = 'inherit';
		button.style.font = 'bold 12px/14px sans-serif';
		button.style.cursor = 'help';
		button.setAttribute( 'aria-pressed', 'false' );

		const tooltip = document.createElement( 'span' );
		tooltip.textContent = infoText;
		tooltip.style.display = 'none';
		tooltip.style.position = 'fixed';
		tooltip.style.width = '220px';
		tooltip.style.maxWidth = 'calc(100vw - 16px)';
		tooltip.style.boxSizing = 'border-box';
		tooltip.style.padding = '7px 9px';
		tooltip.style.background = '#fff';
		tooltip.style.color = '#444';
		tooltip.style.border = '1px solid #aaa';
		tooltip.style.borderRadius = '3px';
		tooltip.style.boxShadow = '0 2px 5px rgba(0, 0, 0, 0.2)';
		tooltip.style.font = '12px/1.35 sans-serif';
		tooltip.style.whiteSpace = 'normal';
		tooltip.style.textAlign = 'left';
		tooltip.style.zIndex = '2147483647';
		tooltip.style.pointerEvents = 'none';

		let pinned = false;
		const positionTooltip = () => {

			const buttonRect = button.getBoundingClientRect();
			const tooltipRect = tooltip.getBoundingClientRect();
			const viewportPadding = 8;
			const gap = 5;
			const maxLeft = Math.max( viewportPadding, window.innerWidth - tooltipRect.width - viewportPadding );
			const left = Math.min( maxLeft, Math.max( viewportPadding, buttonRect.right - tooltipRect.width ) );
			let top = buttonRect.bottom + gap;

			if ( top + tooltipRect.height > window.innerHeight - viewportPadding ) {

				top = buttonRect.top - tooltipRect.height - gap;

			}

			tooltip.style.left = `${left}px`;
			tooltip.style.top = `${Math.max( viewportPadding, top )}px`;

		};
		const showTooltip = () => {

			if ( !tooltip.isConnected ) document.body.appendChild( tooltip );
			tooltip.style.display = 'block';
			positionTooltip();
			window.addEventListener( 'resize', positionTooltip );
			window.addEventListener( 'scroll', positionTooltip, true );

		};
		const removeTooltip = () => {

			tooltip.remove();
			window.removeEventListener( 'resize', positionTooltip );
			window.removeEventListener( 'scroll', positionTooltip, true );

		};
		const hideTooltip = () => {

			if ( !pinned ) removeTooltip();

		};

		button.addEventListener( 'mouseenter', showTooltip );
		button.addEventListener( 'mouseleave', hideTooltip );
		button.addEventListener( 'focus', showTooltip );
		button.addEventListener( 'blur', hideTooltip );
		button.addEventListener( 'click', ( event ) => {

			event.stopPropagation();
			pinned = !pinned;
			button.setAttribute( 'aria-pressed', String( pinned ) );
			button.style.filter = pinned ? 'invert(1)' : 'none';
			if ( pinned ) showTooltip();
			else removeTooltip();

		} );

		wrapper.appendChild( button );
		return wrapper;

	}

	function makeSettingControl( setting, onSettingChange ) {

		const value = getQRCodeRenderSettingValue( config, setting );
		let control;

		if ( setting.type === 'boolean' ) {

			control = new UICheckbox( value );

		} else if ( setting.type === 'select' ) {

			control = new UISelect().setWidth( '96px' );
			control.setOptions( setting.options );
			control.setValue( value );

		} else if ( setting.type === 'color' ) {

			control = new UIColor().setHexValue( value );

		} else {

			control = new UINumber();
			control.setPrecision( setting.precision ?? 2 );
			control.setRange( setting.min ?? -Infinity, setting.max ?? Infinity );
			control.setStep( setting.step ?? 1 );
			control.setWidth( '96px' );
			control.setValue( value );

		}

		control.dom.setAttribute( 'aria-label', setting.label );
		control.onChange( () => {

			const nextValue = setting.type === 'color' ? control.getHexValue() : control.getValue();
			config.setKey( getQRCodeSettingConfigKey( setting ), nextValue );
			onSettingChange?.();

		} );

		return control;

	}

	function setControlValue( control, setting, value ) {

		if ( setting.type === 'color' ) control.setHexValue( value );
		else control.setValue( value );

	}

	// Add the panel heading.
	const header = new UIText( 'QR Code Generator' );
	header.setDisplay( 'block' );
	header.setFontSize( '14px' );
	header.setMarginBottom( '12px' );
	content.add( header );

	content.add( createProjectTitleRow( editor ) );

	const publishButton = new UIButton( editor.strings.getKey( 'menubar/file/publish_arqr' ) );
	publishButton.setWidth( '100%' );
	publishButton.setMarginBottom( '12px' );
	publishButton.onClick( () => editor.signals.publishARQRCodeTrackerApp.dispatch() );
	content.add( publishButton );

	// Sub-tabs ---------------------------------------------------------
	// QR Code AR App shows the current QR code and the settings used when
	// publishing. QR Code Generator is where a new QR image is made; it becomes
	// the current QR code only after Generate QR Code succeeds.
	const qrTabs = new UITabbedPanel();
	qrTabs.dom.style.minWidth = '0';
	qrTabs.dom.style.marginBottom = '8px';

	const appPanel = new UISpan();
	appPanel.setDisplay( 'block' );
	appPanel.dom.style.padding = '10px 0';

	const generatorPanel = new UISpan();
	generatorPanel.setDisplay( 'block' );
	generatorPanel.dom.style.padding = '10px 0';

	// addTab() selects each tab as it is registered, so explicitly return to the
	// AR App tab after both panels have been added for the initial view.
	qrTabs.addTab( 'qr-ar-app', 'QR Code AR App', appPanel );
	qrTabs.addTab( 'qr-generator', 'QR Code Generator', generatorPanel );
	qrTabs.select( 'qr-ar-app' );
	content.add( qrTabs );

	// These labels are too long to sit side by side at the default sidebar width,
	// so give each tab half the row and let its label wrap inside the tab instead
	// of pushing the second tab onto its own line.
	qrTabs.tabsDiv.dom.style.display = 'flex';

	for ( const tab of qrTabs.tabs ) {

		tab.dom.style.flex = '1 1 0';
		tab.dom.style.minWidth = '0';
		tab.dom.style.textAlign = 'center';

	}

	// QR Code AR App tab: current QR code ----------------------------
	// Shows the QR image and content the published app will use.
	const currentSourceText = new UIText( 'Default QR Code' );
	currentSourceText.setDisplay( 'block' );
	currentSourceText.setColor( '#888' );
	currentSourceText.setMarginBottom( '8px' );
	currentSourceText.dom.style.overflowWrap = 'anywhere';
	appPanel.add( currentSourceText );

	const currentPreviewImg = document.createElement( 'img' );
	currentPreviewImg.alt = 'Current QR Code';
	currentPreviewImg.style.display = 'block';
	currentPreviewImg.style.maxWidth = '100%';
	currentPreviewImg.style.maxHeight = '180px';
	currentPreviewImg.style.margin = '0 auto';
	currentPreviewImg.style.objectFit = 'contain';
	appPanel.dom.appendChild( currentPreviewImg );

	const currentInfoLabelRow = new UIRow();
	currentInfoLabelRow.setMarginTop( '10px' );
	currentInfoLabelRow.setMarginBottom( '4px' );
	currentInfoLabelRow.dom.style.display = 'grid';
	currentInfoLabelRow.dom.style.gridTemplateColumns = 'minmax(0, 1fr) 16px';
	currentInfoLabelRow.dom.style.gap = '6px';
	currentInfoLabelRow.add( new UIText( 'Current QR Code Info' ) );
	currentInfoLabelRow.dom.appendChild( makeInfoButton(
		'The text encoded in the current QR code. It changes when a new QR code is generated on the QR Code Generator tab. Until then, the default QR code is used.'
	) );
	appPanel.add( currentInfoLabelRow );

	const currentInfoText = new UIText( DEFAULT_QR_CODE_CONTENT );
	currentInfoText.setDisplay( 'block' );
	currentInfoText.setColor( '#888' );
	currentInfoText.setMarginBottom( '8px' );
	currentInfoText.dom.style.whiteSpace = 'normal';
	currentInfoText.dom.style.overflowWrap = 'anywhere';
	currentInfoText.dom.style.userSelect = 'text';
	appPanel.add( currentInfoText );

	const currentStaleText = new UIText( 'The QR Code Generator tab has changes that have not been generated yet.' );
	currentStaleText.setDisplay( 'none' );
	currentStaleText.setColor( '#d89b35' );
	currentStaleText.setMarginBottom( '8px' );
	currentStaleText.dom.style.fontSize = '11px';
	currentStaleText.dom.style.lineHeight = '1.35';
	currentStaleText.dom.style.whiteSpace = 'normal';
	appPanel.add( currentStaleText );

	// QR Code Generator tab --------------------------------------------
	const generatedOutput = new UISpan();
	generatedOutput.setDisplay( 'none' );
	generatedOutput.setWidth( '100%' );
	generatedOutput.setMarginBottom( '8px' );

	const qrCodePreview = new UISpan();
	qrCodePreview.setDisplay( 'block' );
	qrCodePreview.dom.style.width = 'fit-content';
	qrCodePreview.dom.style.maxWidth = '100%';
	qrCodePreview.dom.style.position = 'relative';
	qrCodePreview.dom.style.aspectRatio = '1';
	qrCodePreview.dom.style.margin = '0 auto';
	qrCodePreview.dom.style.background = '#fff';
	qrCodePreview.dom.style.boxSizing = 'border-box';
	qrCodePreview.dom.setAttribute( 'aria-label', 'Generated QR Code' );
	generatedOutput.add( qrCodePreview );
	generatorPanel.add( generatedOutput );

	const generatorInputLabel = new UIText( 'QR Code Content' );
	generatorInputLabel.setDisplay( 'block' );
	generatorInputLabel.setMarginBottom( '6px' );
	generatorPanel.add( generatorInputLabel );

	const generatorInput = new UIInput( '' );
	generatorInput.setWidth( '100%' );
	generatorInput.setMarginBottom( '8px' );
	generatorInput.dom.placeholder = 'Enter text';
	generatorInput.dom.setAttribute( 'aria-label', 'Text to encode in the QR Code' );
	generatorInput.dom.style.boxSizing = 'border-box';
	generatorPanel.add( generatorInput );

	function addGeneratorSettingRow( labelText, control, infoText, parent = generatorPanel ) {

		const row = new UIRow();
		row.setMarginBottom( '6px' );
		row.dom.style.display = 'grid';
		row.dom.style.gridTemplateColumns = 'minmax(0, 1fr) 16px 96px';
		row.dom.style.gap = '6px';
		row.dom.style.alignItems = 'center';

		const label = new UIText( labelText );
		label.dom.style.whiteSpace = 'normal';
		label.dom.style.overflowWrap = 'anywhere';
		row.add( label );
		row.dom.appendChild( makeInfoButton( infoText ) );
		row.add( control );
		parent.add( row );

	}

	const generatorSettingsTitle = new UIText( 'QR Image Settings' );
	generatorSettingsTitle.setDisplay( 'block' );
	generatorSettingsTitle.setFontSize( '13px' );
	generatorSettingsTitle.setMarginBottom( '8px' );
	generatorPanel.add( generatorSettingsTitle );

	const generatorSize = new UINumber( 192 );
	generatorSize.setPrecision( 0 );
	generatorSize.setRange( 64, 2048 );
	generatorSize.setStep( 16 );
	generatorSize.setWidth( '96px' );
	generatorSize.setValue( 192 );
	generatorSize.dom.setAttribute( 'aria-label', 'QR Code size in pixels' );
	addGeneratorSettingRow(
		'Code Size (px)',
		generatorSize,
		'Width and height of the QR symbol in pixels before the quiet zone is added. Larger sizes produce sharper printed codes and help dense codes scan reliably.'
	);

	const generatorForegroundColor = new UIColor().setValue( '#000000' ).setWidth( '96px' );
	generatorForegroundColor.dom.setAttribute( 'aria-label', 'QR Code foreground color' );
	addGeneratorSettingRow(
		'Foreground',
		generatorForegroundColor,
		'Color of the dark QR modules. Choose a color with strong contrast against the background.'
	);

	const generatorBackgroundColor = new UIColor().setValue( '#ffffff' ).setWidth( '96px' );
	generatorBackgroundColor.dom.setAttribute( 'aria-label', 'QR Code background color' );
	addGeneratorSettingRow(
		'Background',
		generatorBackgroundColor,
		'Color of the light QR modules and surrounding quiet zone. A light, high-contrast background is the most reliable.'
	);

	const generatorCorrectionLevel = new UISelect().setWidth( '96px' );
	generatorCorrectionLevel.setOptions( {
		L: 'Low - 7%',
		M: 'Med - 15%',
		Q: 'Quartile - 25%',
		H: 'High - 30%'
	} );
	generatorCorrectionLevel.setValue( 'H' );
	generatorCorrectionLevel.dom.setAttribute( 'aria-label', 'QR Code error correction level' );
	addGeneratorSettingRow(
		'Error Correction',
		generatorCorrectionLevel,
		'Approximate percentage of damage the QR code can recover from. Higher levels improve resilience but produce a denser code.'
	);

	const generatorQuietZone = new UINumber( 4 );
	generatorQuietZone.setPrecision( 0 );
	generatorQuietZone.setRange( 0, 16 );
	generatorQuietZone.setStep( 1 );
	generatorQuietZone.setWidth( '96px' );
	generatorQuietZone.setValue( 4 );
	generatorQuietZone.dom.setAttribute( 'aria-label', 'QR Code quiet zone in modules' );
	addGeneratorSettingRow(
		'Quiet Zone',
		generatorQuietZone,
		'Blank margin around the QR code, measured in modules. Four modules is the QR standard and is recommended for reliable scanning.'
	);

	const logoTitle = new UIText( 'Logo Overlay' );
	logoTitle.setDisplay( 'block' );
	logoTitle.setFontSize( '13px' );
	logoTitle.setMarginTop( '12px' );
	logoTitle.setMarginBottom( '8px' );
	generatorPanel.add( logoTitle );

	const logoFileInput = document.createElement( 'input' );
	logoFileInput.type = 'file';
	logoFileInput.accept = 'image/png,image/jpeg,image/webp';
	logoFileInput.style.display = 'none';
	logoFileInput.setAttribute( 'aria-label', 'Choose a logo image file' );

	const chooseLogoButton = new UIButton( 'Choose Logo' );
	chooseLogoButton.setWidth( '96px' );
	chooseLogoButton.onClick( () => logoFileInput.click() );
	addGeneratorSettingRow(
		'Logo Image',
		chooseLogoButton,
		'Choose a local PNG, JPEG, or WebP image. Files are processed only in this browser; SVG files and remote URLs are not accepted.'
	);
	generatorPanel.dom.appendChild( logoFileInput );

	const logoStatus = new UIText( 'No logo selected.' );
	logoStatus.setDisplay( 'block' );
	logoStatus.setColor( '#888' );
	logoStatus.setMarginBottom( '8px' );
	logoStatus.dom.style.fontSize = '11px';
	logoStatus.dom.style.overflowWrap = 'anywhere';
	logoStatus.dom.setAttribute( 'role', 'status' );
	logoStatus.dom.setAttribute( 'aria-live', 'polite' );
	generatorPanel.add( logoStatus );

	const logoSettings = new UISpan();
	logoSettings.setDisplay( 'none' );
	logoSettings.setWidth( '100%' );
	generatorPanel.add( logoSettings );

	const generatorLogoSize = new UINumber( 15 );
	generatorLogoSize.setPrecision( 0 );
	generatorLogoSize.setRange( 5, 20 );
	generatorLogoSize.setStep( 1 );
	generatorLogoSize.setWidth( '96px' );
	generatorLogoSize.setValue( 15 );
	generatorLogoSize.dom.setAttribute( 'aria-label', 'Logo size as a percentage of the QR Code' );
	addGeneratorSettingRow(
		'Logo Size (%)',
		generatorLogoSize,
		'Total width of the centered logo area as a percentage of the QR symbol. It is capped at 20% to limit interference with scanning.',
		logoSettings
	);

	const generatorLogoFit = new UISelect().setWidth( '96px' );
	generatorLogoFit.setOptions( { contain: 'Contain', cover: 'Cover' } );
	generatorLogoFit.setValue( 'contain' );
	generatorLogoFit.dom.setAttribute( 'aria-label', 'Logo image fit' );
	addGeneratorSettingRow(
		'Logo Fit',
		generatorLogoFit,
		'Contain preserves the complete image. Cover fills the logo area by cropping equally from the image edges.',
		logoSettings
	);

	const generatorLogoPadding = new UINumber( 12 );
	generatorLogoPadding.setPrecision( 0 );
	generatorLogoPadding.setRange( 0, 30 );
	generatorLogoPadding.setStep( 1 );
	generatorLogoPadding.setWidth( '96px' );
	generatorLogoPadding.setValue( 12 );
	generatorLogoPadding.dom.setAttribute( 'aria-label', 'Logo padding percentage' );
	addGeneratorSettingRow(
		'Logo Padding (%)',
		generatorLogoPadding,
		'Inset between the logo and its background plate, measured as a percentage of the reserved logo area. The plate uses the QR background color.',
		logoSettings
	);

	const generatorLogoRadius = new UINumber( 12 );
	generatorLogoRadius.setPrecision( 0 );
	generatorLogoRadius.setRange( 0, 50 );
	generatorLogoRadius.setStep( 1 );
	generatorLogoRadius.setWidth( '96px' );
	generatorLogoRadius.setValue( 12 );
	generatorLogoRadius.dom.setAttribute( 'aria-label', 'Logo corner radius percentage' );
	addGeneratorSettingRow(
		'Corner Radius (%)',
		generatorLogoRadius,
		'Rounds the logo and background plate corners. Zero keeps square corners; 50 creates the maximum rounding.',
		logoSettings
	);

	const removeLogoButton = new UIButton( 'Remove Logo' );
	removeLogoButton.setWidth( '100%' );
	removeLogoButton.setMarginBottom( '8px' );
	logoSettings.add( removeLogoButton );

	const maxLogoFileSize = 5 * 1024 * 1024;
	const maxLogoDimension = 4096;
	const maxLogoPixels = 16 * 1024 * 1024;
	let logoImage;
	let logoBlob;
	let logoFileName = '';
	let logoLoadRequest = 0;

	function setLogoStatus( message, isError = false ) {

		logoStatus.setValue( message );
		logoStatus.setColor( isError ? '#d44' : '#888' );

	}

	async function getRasterImageType( file ) {

		const bytes = new Uint8Array( await file.slice( 0, 12 ).arrayBuffer() );
		const isPNG = bytes.length >= 8 &&
			bytes[ 0 ] === 0x89 && bytes[ 1 ] === 0x50 && bytes[ 2 ] === 0x4e && bytes[ 3 ] === 0x47 &&
			bytes[ 4 ] === 0x0d && bytes[ 5 ] === 0x0a && bytes[ 6 ] === 0x1a && bytes[ 7 ] === 0x0a;
		const isJPEG = bytes.length >= 3 && bytes[ 0 ] === 0xff && bytes[ 1 ] === 0xd8 && bytes[ 2 ] === 0xff;
		const isWebP = bytes.length >= 12 &&
			String.fromCharCode( ...bytes.slice( 0, 4 ) ) === 'RIFF' &&
			String.fromCharCode( ...bytes.slice( 8, 12 ) ) === 'WEBP';

		if ( isPNG ) return 'image/png';
		if ( isJPEG ) return 'image/jpeg';
		if ( isWebP ) return 'image/webp';
		return undefined;

	}

	removeLogoButton.onClick( () => {

		logoLoadRequest ++;
		logoImage?.close();
		logoImage = undefined;
		logoBlob = undefined;
		logoFileName = '';
		logoFileInput.value = '';
		chooseLogoButton.setDisabled( false );
		logoSettings.setDisplay( 'none' );
		logoStatus.dom.title = '';
		setLogoStatus( 'No logo selected.' );

		markQRCodeStale();

	} );

	logoFileInput.addEventListener( 'change', async () => {

		const file = logoFileInput.files?.[ 0 ];
		logoFileInput.value = '';

		if ( file === undefined ) return;

		const request = ++ logoLoadRequest;
		chooseLogoButton.setDisabled( true );
		setLogoStatus( `Loading ${file.name}...` );

		try {

			if ( file.size > maxLogoFileSize ) {

				throw new Error( 'Logo files must be 5 MB or smaller.' );

			}

			if ( await getRasterImageType( file ) === undefined ) {

				throw new Error( 'Choose a valid PNG, JPEG, or WebP image.' );

			}

			if ( typeof createImageBitmap !== 'function' ) {

				throw new Error( 'This browser cannot decode logo images.' );

			}

			const decodedImage = await createImageBitmap( file );

			if ( request !== logoLoadRequest ) {

				decodedImage.close();
				return;

			}

			if ( decodedImage.width > maxLogoDimension || decodedImage.height > maxLogoDimension ||
				decodedImage.width * decodedImage.height > maxLogoPixels ) {

				decodedImage.close();
				throw new Error( 'Logo images must be at most 4096 px per side and 16 megapixels.' );

			}

			logoImage?.close();
			logoImage = decodedImage;
			logoBlob = file;
			logoFileName = file.name;
			generatorCorrectionLevel.setValue( 'H' );
			logoSettings.setDisplay( 'block' );
			logoStatus.dom.title = file.name;
			setLogoStatus( `Loaded: ${file.name}. High error correction selected.` );

			markQRCodeStale();

		} catch ( error ) {

			if ( request === logoLoadRequest ) {

				setLogoStatus( error instanceof Error ? error.message : 'Unable to load the logo image.', true );

			}

		} finally {

			if ( request === logoLoadRequest ) chooseLogoButton.setDisabled( false );

		}

	} );

	function addRoundedRectanglePath( context, x, y, width, height, radius ) {

		const clampedRadius = Math.min( Math.max( radius, 0 ), width / 2, height / 2 );
		context.beginPath();
		context.moveTo( x + clampedRadius, y );
		context.lineTo( x + width - clampedRadius, y );
		context.quadraticCurveTo( x + width, y, x + width, y + clampedRadius );
		context.lineTo( x + width, y + height - clampedRadius );
		context.quadraticCurveTo( x + width, y + height, x + width - clampedRadius, y + height );
		context.lineTo( x + clampedRadius, y + height );
		context.quadraticCurveTo( x, y + height, x, y + height - clampedRadius );
		context.lineTo( x, y + clampedRadius );
		context.quadraticCurveTo( x, y, x + clampedRadius, y );
		context.closePath();

	}

	function drawLogoOverlay( canvas, backgroundColor ) {

		if ( logoImage === undefined ) return;

		const context = canvas.getContext( '2d' );
		const logoAreaSize = Math.round( canvas.width * generatorLogoSize.getValue() / 100 );
		const logoAreaX = ( canvas.width - logoAreaSize ) / 2;
		const logoAreaY = ( canvas.height - logoAreaSize ) / 2;
		const padding = logoAreaSize * generatorLogoPadding.getValue() / 100;
		const innerSize = logoAreaSize - padding * 2;
		const innerX = logoAreaX + padding;
		const innerY = logoAreaY + padding;
		const plateRadius = logoAreaSize * generatorLogoRadius.getValue() / 100;
		const innerRadius = Math.max( 0, plateRadius - padding );

		context.save();
		context.fillStyle = backgroundColor;
		addRoundedRectanglePath( context, logoAreaX, logoAreaY, logoAreaSize, logoAreaSize, plateRadius );
		context.fill();

		addRoundedRectanglePath( context, innerX, innerY, innerSize, innerSize, innerRadius );
		context.clip();
		context.imageSmoothingEnabled = true;
		context.imageSmoothingQuality = 'high';

		if ( generatorLogoFit.getValue() === 'cover' ) {

			const sourceSize = Math.min( logoImage.width, logoImage.height );
			const sourceX = ( logoImage.width - sourceSize ) / 2;
			const sourceY = ( logoImage.height - sourceSize ) / 2;
			context.drawImage(
				logoImage,
				sourceX, sourceY, sourceSize, sourceSize,
				innerX, innerY, innerSize, innerSize
			);

		} else {

			const scale = Math.min( innerSize / logoImage.width, innerSize / logoImage.height );
			const logoWidth = logoImage.width * scale;
			const logoHeight = logoImage.height * scale;
			const logoX = innerX + ( innerSize - logoWidth ) / 2;
			const logoY = innerY + ( innerSize - logoHeight ) / 2;
			context.drawImage( logoImage, logoX, logoY, logoWidth, logoHeight );

		}

		context.restore();

	}

	function createComposedQRCodeCanvas( sourceCanvas, backgroundColor ) {

		const canvas = document.createElement( 'canvas' );
		canvas.width = sourceCanvas.width;
		canvas.height = sourceCanvas.height;

		const context = canvas.getContext( '2d' );
		context.imageSmoothingEnabled = false;
		context.drawImage( sourceCanvas, 0, 0 );
		drawLogoOverlay( canvas, backgroundColor );

		return canvas;

	}

	let generatedCanvas;
	let generatedQuietZone = 0;
	let generatedBackgroundColor = '#ffffff';

	function createDownloadCanvas() {

		if ( generatedCanvas === undefined ) return undefined;

		const downloadCanvas = document.createElement( 'canvas' );
		downloadCanvas.width = generatedCanvas.width + generatedQuietZone * 2;
		downloadCanvas.height = generatedCanvas.height + generatedQuietZone * 2;

		const context = downloadCanvas.getContext( '2d' );
		context.fillStyle = generatedBackgroundColor;
		context.fillRect( 0, 0, downloadCanvas.width, downloadCanvas.height );
		context.drawImage( generatedCanvas, generatedQuietZone, generatedQuietZone );

		return downloadCanvas;

	}

	const saveQRCodeButton = new UIButton( 'Download Current QR Code' );
	saveQRCodeButton.setWidth( '100%' );
	saveQRCodeButton.setDisplay( 'none' );
	saveQRCodeButton.setMarginTop( '8px' );
	saveQRCodeButton.setMarginBottom( '12px' );
	saveQRCodeButton.onClick( () => {

		if ( generatedQRCodeImageDataURL === '' ) return;

		const link = document.createElement( 'a' );
		link.href = generatedQRCodeImageDataURL;
		link.download = 'qrcode.png';
		document.body.appendChild( link );
		link.click();
		link.remove();

	} );
	generatedOutput.add( saveQRCodeButton );

	const resetQRCodeButton = new UIButton( 'Reset Generated QR Code' );
	resetQRCodeButton.setWidth( '100%' );
	resetQRCodeButton.setMarginBottom( '12px' );
	resetQRCodeButton.onClick( () => {

		if ( !confirm( 'Reset the active generated QR Code?' ) ) return;

		setMarkerSystemState( 'qr', null );
		editor.signals.markerStateChanged.dispatch( 'qr' );
		generationStatus.setValue( 'Reset the generated QR Code.' );

	} );
	generatedOutput.add( resetQRCodeButton );

	const generateQRCodeButton = new UIButton( 'Generate QR Code' );
	generateQRCodeButton.setWidth( '100%' );
	generateQRCodeButton.setMarginBottom( '8px' );

	const generationStatus = new UIText( 'Changes are applied when Generate QR Code is pressed.' );
	generationStatus.setDisplay( 'block' );
	generationStatus.setColor( '#888' );
	generationStatus.setMarginBottom( '8px' );
	generationStatus.dom.style.fontSize = '11px';
	generationStatus.dom.style.lineHeight = '1.35';
	generationStatus.dom.style.whiteSpace = 'normal';
	generationStatus.dom.setAttribute( 'role', 'status' );
	generationStatus.dom.setAttribute( 'aria-live', 'polite' );
	generationStatus.dom.setAttribute( 'aria-label', 'QR Code generation status' );

	const publishOptions = new UISpan();
	publishOptions.setDisplay( 'block' );
	publishOptions.setWidth( '100%' );

	const includePublishedQRCodeCheckbox = new UICheckbox( includeQRCodeInPublishedApp );
	includePublishedQRCodeCheckbox.dom.setAttribute( 'aria-label', 'Include marker in Published QR App' );
	includePublishedQRCodeCheckbox.onChange( function () {

		includeQRCodeInPublishedApp = this.getValue();
		commitQRCodeState();

	} );
	addGeneratorSettingRow(
		'Include marker in Published QR App',
		includePublishedQRCodeCheckbox,
		'Adds the last successfully generated QR image to the published ZIP as qrcode.png, or the default QR marker if you have not generated one. Later control changes do not alter the bundled image until you generate again.',
		publishOptions
	);

	function markQRCodeStale() {

		if ( generatedQRCodeImageDataURL === '' ) {

			generationStatus.setValue( 'Changes are applied when Generate QR Code is pressed.' );
			generationStatus.setColor( '#888' );
			generationStatus.dom.style.fontWeight = 'normal';
			return;

		}

		generationStatus.setValue( 'Preview is out of date. Press Generate QR Code to apply changes.' );
		generationStatus.setColor( '#d89b35' );
		generationStatus.dom.style.fontWeight = 'bold';
		saveQRCodeButton.setDisabled( true );
		qrCodePreview.setOpacity( '0.65' );
		qrCodePreview.dom.setAttribute( 'aria-label', 'Generated QR Code (out of date)' );
		currentStaleText.setDisplay( 'block' );

	}

	function commitQRCodeState( replaceGeneratedSettings = false ) {

		if ( generatedQRCodeImageDataURL === '' ) return;

		const existingState = getMarkerSystemState( 'qr' ) || {};
		const state = {
			...existingState,
			imageDataURL: generatedQRCodeImageDataURL,
			content: generatedQRCodeContent,
			includeInPublishedApp: includeQRCodeInPublishedApp,
			trackSpecificQRCode: trackSpecificQRCode,
			qrCodeInfo: qrCodeInfo
		};

		if ( replaceGeneratedSettings ) {

			Object.assign( state, {
				size: generatorSize.getValue(),
				foregroundColor: generatorForegroundColor.getValue(),
				backgroundColor: generatorBackgroundColor.getValue(),
				correctionLevel: generatorCorrectionLevel.getValue(),
				quietZoneModules: generatorQuietZone.getValue(),
				previewPixelSize: generatedCanvas === undefined ? undefined : generatedCanvas.width + generatedQuietZone * 2,
				logoBlob: logoBlob,
				logoFileName: logoFileName,
				logoSize: generatorLogoSize.getValue(),
				logoFit: generatorLogoFit.getValue(),
				logoPadding: generatorLogoPadding.getValue(),
				logoRadius: generatorLogoRadius.getValue()
			} );

		}

		setMarkerSystemState( 'qr', state );
		editor.signals.markerStateChanged.dispatch( 'qr' );

	}

	function generateQRCode() {

		const text = generatorInput.getValue();
		generatorInput.dom.setCustomValidity( '' );

		if ( text.trim() === '' ) {

			generatorInput.dom.setCustomValidity( 'Enter text to generate a QR Code.' );
			generatorInput.dom.reportValidity();
			return;

		}

		qrCodePreview.clear();

		try {

			const size = generatorSize.getValue();
			const foregroundColor = generatorForegroundColor.getValue();
			const backgroundColor = generatorBackgroundColor.getValue();
			const quietZoneModules = generatorQuietZone.getValue();

			const qrCode = new QRCode( qrCodePreview.dom, {
				text,
				width: size,
				height: size,
				colorDark: foregroundColor,
				colorLight: backgroundColor,
				correctLevel: QRCode.CorrectLevel[ generatorCorrectionLevel.getValue() ]
			} );

			const sourceCanvas = qrCodePreview.dom.querySelector( 'canvas' );

			if ( sourceCanvas === null ) {

				throw new Error( 'Unable to create the QR Code canvas.' );

			}

			generatedCanvas = createComposedQRCodeCanvas( sourceCanvas, backgroundColor );
			qrCodePreview.clear();
			qrCodePreview.dom.appendChild( generatedCanvas );
			const moduleCount = qrCode._oQRCode.getModuleCount();
			generatedQuietZone = Math.ceil( size / moduleCount * quietZoneModules );
			generatedBackgroundColor = backgroundColor;
			const previousQRCodeContent = getCurrentQRCodeContent();
			generatedQRCodeImageDataURL = createDownloadCanvas().toDataURL( 'image/png' );
			generatedQRCodeContent = text;

			// If "Enter the QR Code Info" still holds the text that was filled in from
			// the previous QR code, keep it in step with the new one. Text the user
			// typed themselves is left alone.
			if ( qrCodeInfo === previousQRCodeContent ) {

				qrCodeInfo = text;
				qrCodeInfoInput.setValue( qrCodeInfo );

			}

			const generatedSize = size + generatedQuietZone * 2;
			const previewQuietZone = generatedQuietZone / generatedSize * 100;
			const previewCodeSize = size / generatedSize * 100;
			qrCodePreview.dom.style.width = `${generatedSize}px`;
			qrCodePreview.dom.style.background = backgroundColor;
			qrCodePreview.dom.style.padding = '0';

			for ( const outputElement of qrCodePreview.dom.querySelectorAll( 'canvas, img' ) ) {

				outputElement.style.position = 'absolute';
				outputElement.style.left = `${previewQuietZone}%`;
				outputElement.style.top = `${previewQuietZone}%`;
				outputElement.style.width = `${previewCodeSize}%`;
				outputElement.style.height = `${previewCodeSize}%`;

			}

			generatedOutput.setDisplay( 'block' );
			saveQRCodeButton.setDisplay( '' );
			saveQRCodeButton.setDisabled( false );
			qrCodePreview.setOpacity( '1' );
			qrCodePreview.dom.setAttribute( 'aria-label', 'Generated QR Code' );
			generationStatus.setValue( 'Preview matches the current content and settings.' );
			generationStatus.setColor( '#888' );
			generationStatus.dom.style.fontWeight = 'normal';
			currentStaleText.setDisplay( 'none' );
			commitQRCodeState( true );

		} catch ( error ) {

			generatedCanvas = undefined;
			generatedOutput.setDisplay( 'none' );
			saveQRCodeButton.setDisplay( 'none' );
			generationStatus.setValue( 'QR Code generation failed. Review the content or settings and try again.' );
			generationStatus.setColor( '#d44' );
			generationStatus.dom.style.fontWeight = 'bold';
			generatorInput.dom.setCustomValidity( error instanceof Error ? error.message : 'Unable to generate QR Code.' );
			generatorInput.dom.reportValidity();

		}

	}

	generateQRCodeButton.onClick( generateQRCode );
	generatorInput.onInput( () => {

		generatorInput.dom.setCustomValidity( '' );
		markQRCodeStale();

	} );
	generatorSize.onChange( markQRCodeStale );
	generatorForegroundColor.onInput( markQRCodeStale );
	generatorBackgroundColor.onInput( markQRCodeStale );
	generatorCorrectionLevel.onChange( markQRCodeStale );
	generatorQuietZone.onChange( markQRCodeStale );
	generatorLogoSize.onChange( markQRCodeStale );
	generatorLogoFit.onChange( markQRCodeStale );
	generatorLogoPadding.onChange( markQRCodeStale );
	generatorLogoRadius.onChange( markQRCodeStale );
	generatorInput.onKeyDown( ( event ) => {

		if ( event.key === 'Enter' ) {

			event.preventDefault();
			generateQRCode();

		}

	} );
	generatorPanel.add( generateQRCodeButton );
	generatorPanel.add( generationStatus );

	// QR Code AR App tab: publishing and tracking ------------------
	appPanel.add( new UIHorizontalRule().setMarginBottom( '12px' ) );
	appPanel.add( publishOptions );

	// UIRow groups the label and checkbox horizontally. The fixed label width
	// keeps this control aligned with other sidebar controls.
	const trackingRow = new UIRow();
	trackingRow.dom.style.display = 'grid';
	trackingRow.dom.style.gridTemplateColumns = 'minmax(0, 1fr) 16px 96px';
	trackingRow.dom.style.gap = '6px';
	const trackingCheckbox = new UICheckbox( trackSpecificQRCode );
	trackingCheckbox.dom.setAttribute( 'aria-label', 'Track specific QR Code' );
	trackingRow.add( new UIText( 'Track specific QR Code' ) );
	trackingRow.dom.appendChild( makeInfoButton(
		'When enabled, the published app responds only to a QR code containing exactly the text entered below.'
	) );
	trackingRow.add( trackingCheckbox );
	appPanel.add( trackingRow );

	// This section is only needed when the user wants to track one particular
	// QR code. It starts hidden unless the setting is already enabled.
	const qrCodeInfoSection = new UISpan();
	qrCodeInfoSection.setDisplay( trackSpecificQRCode ? 'block' : 'none' );
	qrCodeInfoSection.setMarginTop( '8px' );

	// The text the published app tracks. Turning on Track specific QR Code fills
	// an empty field with the Current QR Code Info; text the user typed is kept.
	// Editing it never changes the QR Code Content input on the generator tab.
	const qrCodeInfoLabelRow = new UIRow();
	qrCodeInfoLabelRow.setMarginBottom( '6px' );
	qrCodeInfoLabelRow.dom.style.display = 'grid';
	qrCodeInfoLabelRow.dom.style.gridTemplateColumns = 'minmax(0, 1fr) 16px';
	qrCodeInfoLabelRow.dom.style.gap = '6px';
	qrCodeInfoLabelRow.add( new UIText( 'Enter the QR Code Info' ) );
	qrCodeInfoLabelRow.dom.appendChild( makeInfoButton(
		'Exact text the published app tracks. It is filled in from the Current QR Code Info when Track specific QR Code is turned on. Change it to track another QR code, such as one made outside the editor. This does not change the QR Code Content on the QR Code Generator tab.'
	) );
	qrCodeInfoSection.add( qrCodeInfoLabelRow );

	// UIInput wraps a normal text input. Initialize it with the shared value so
	// the visible control reflects the current editor-session state.
	const qrCodeInfoInput = new UIInput( qrCodeInfo );
	qrCodeInfoInput.setWidth( '100%' );
	qrCodeInfoInput.dom.setAttribute( 'aria-label', 'Enter the QR Code Info' );
	qrCodeInfoInput.dom.setAttribute( 'aria-describedby', 'qr-tracked-code-description' );
	qrCodeInfoInput.dom.style.boxSizing = 'border-box';
	qrCodeInfoInput.onInput( function () {

		// onInput fires as the user types. Keeping this shared value updated means
		// Publish can read the latest text even if the input has not lost focus.
		qrCodeInfo = this.getValue();
		updateTrackedQRCodeText();
		commitQRCodeState();

	} );
	qrCodeInfoSection.add( qrCodeInfoInput );

	// Tells the user exactly which value the published app will track.
	const trackedQRCodeText = new UIText( '' );
	trackedQRCodeText.setDisplay( 'block' );
	trackedQRCodeText.setColor( '#888' );
	trackedQRCodeText.setMarginTop( '6px' );
	trackedQRCodeText.dom.id = 'qr-tracked-code-description';
	trackedQRCodeText.dom.style.fontSize = '11px';
	trackedQRCodeText.dom.style.lineHeight = '1.35';
	trackedQRCodeText.dom.style.whiteSpace = 'normal';
	trackedQRCodeText.dom.style.overflowWrap = 'anywhere';
	trackedQRCodeText.dom.style.userSelect = 'text';
	qrCodeInfoSection.add( trackedQRCodeText );
	appPanel.add( qrCodeInfoSection );

	function updateTrackedQRCodeText() {

		const currentContent = getCurrentQRCodeContent();
		let message;

		if ( !hasQRCodeInfoOverride() ) {

			message = `The field is empty, so the Current QR Code Info will be tracked: ${currentContent}`;

		} else if ( qrCodeInfo === currentContent ) {

			message = 'Matches the Current QR Code Info.';

		} else {

			message = 'Differs from the Current QR Code Info. The published app will track the text above.';

		}

		trackedQRCodeText.setValue( message );

	}

	// Refresh the AR App tab's preview and text from the current QR code.
	function updateCurrentQRCodeDisplay() {

		const hasGeneratedQRCode = generatedQRCodeImageDataURL !== '';
		currentPreviewImg.src = hasGeneratedQRCode ? generatedQRCodeImageDataURL : DEFAULT_QR_CODE_IMAGE_URL;
		currentSourceText.setValue( hasGeneratedQRCode ? 'Generated QR Code' : 'Default QR Code' );
		currentInfoText.setValue( getCurrentQRCodeContent() );
		updateTrackedQRCodeText();

	}

	appPanel.add( new UIHorizontalRule().setMarginTop( '12px' ) );

	const settingsTitle = new UIText( 'QR Tracker Settings' );
	settingsTitle.setDisplay( 'block' );
	settingsTitle.setFontSize( '13px' );
	settingsTitle.setMarginBottom( '8px' );
	appPanel.add( settingsTitle );

	const settingControls = [];
	const trackingPresetOptions = Object.fromEntries( QR_CODE_TRACKING_PRESETS.map( ( preset ) => [ preset.id, preset.label ] ) );
	trackingPresetOptions.custom = 'Custom';

	const trackingPresetSelect = new UISelect().setWidth( '150px' );
	trackingPresetSelect.setOptions( trackingPresetOptions );
	trackingPresetSelect.dom.setAttribute( 'aria-label', 'QR tracking preset' );
	const customPresetOption = trackingPresetSelect.dom.querySelector( 'option[value="custom"]' );
	if ( customPresetOption !== null ) customPresetOption.disabled = true;

	const trackingPresetRow = new UIRow();
	trackingPresetRow.setMarginBottom( '6px' );
	trackingPresetRow.dom.style.display = 'grid';
	trackingPresetRow.dom.style.gridTemplateColumns = 'minmax(0, 1fr) 16px 150px';
	trackingPresetRow.dom.style.gap = '6px';
	trackingPresetRow.dom.style.alignItems = 'center';
	trackingPresetRow.add( new UIText( 'Tracking Preset' ) );
	trackingPresetRow.dom.appendChild( makeInfoButton(
		'Loads a complete tracking-behavior profile without changing the measured QR Size or model appearance. Editing a setting managed by the profile changes this selection to Custom.'
	) );
	trackingPresetRow.add( trackingPresetSelect );
	appPanel.add( trackingPresetRow );

	const trackingPresetDescription = new UIText( '' );
	trackingPresetDescription.setDisplay( 'block' );
	trackingPresetDescription.setColor( '#888' );
	trackingPresetDescription.setMarginBottom( '10px' );
	trackingPresetDescription.dom.style.fontSize = '11px';
	trackingPresetDescription.dom.style.lineHeight = '1.35';
	trackingPresetDescription.dom.style.whiteSpace = 'normal';
	trackingPresetDescription.dom.setAttribute( 'role', 'status' );
	trackingPresetDescription.dom.setAttribute( 'aria-live', 'polite' );
	appPanel.add( trackingPresetDescription );

	function getSettingControlByPath( path ) {

		return settingControls.find( ( entry ) => entry.setting.path.join( '/' ) === path );

	}

	function updateTrackingPresetSelection() {

		const matchingPreset = QR_CODE_TRACKING_PRESETS.find( ( preset ) =>
			QR_CODE_TRACKING_PRESET_SETTING_PATHS.every( ( path ) => {

				const entry = getSettingControlByPath( path );
				return entry !== undefined && entry.control.getValue() === preset.values[ path ];

			} )
		);

		trackingPresetSelect.setValue( matchingPreset?.id ?? 'custom' );
		trackingPresetDescription.setValue(
			matchingPreset?.description ?? 'These tracking controls no longer match a preset.'
		);

	}

	function applyTrackingPreset( preset ) {

		const configValues = [];

		for ( const path of QR_CODE_TRACKING_PRESET_SETTING_PATHS ) {

			const entry = getSettingControlByPath( path );

			if ( entry === undefined ) {

				throw new Error( `Unable to apply QR tracking preset setting: ${path}` );

			}

			const value = preset.values[ path ];
			setControlValue( entry.control, entry.setting, value );
			configValues.push( getQRCodeSettingConfigKey( entry.setting ), value );

		}

		config.setKey( ...configValues );
		updateTrackingPresetSelection();

	}

	trackingPresetSelect.onChange( function () {

		const preset = QR_CODE_TRACKING_PRESETS.find( ( entry ) => entry.id === this.getValue() );
		if ( preset !== undefined ) applyTrackingPreset( preset );

	} );

	for ( const group of QR_CODE_RENDER_SETTING_GROUPS ) {

		const groupElement = document.createElement( 'details' );
		groupElement.open = group.open === true;
		groupElement.style.marginBottom = '8px';
		groupElement.style.borderBottom = '1px solid #ccc';
		groupElement.style.paddingBottom = '6px';

		const groupSummary = document.createElement( 'summary' );
		groupSummary.textContent = group.title;
		groupSummary.style.cursor = 'pointer';
		groupSummary.style.fontSize = '12px';
		groupSummary.style.fontWeight = 'bold';
		groupSummary.style.marginBottom = '8px';
		groupElement.appendChild( groupSummary );

		const groupDescription = document.createElement( 'p' );
		groupDescription.textContent = group.description;
		groupDescription.style.margin = '0 0 10px 0';
		groupDescription.style.color = '#888';
		groupDescription.style.fontSize = '12px';
		groupDescription.style.lineHeight = '1.4';
		groupDescription.style.userSelect = 'text';
		groupElement.appendChild( groupDescription );

		for ( const setting of group.settings ) {

			const row = new UIRow();
			row.setMarginBottom( '6px' );
			row.dom.style.display = 'grid';
			row.dom.style.gridTemplateColumns = 'minmax(0, 1fr) 16px 96px';
			row.dom.style.gap = '6px';
			row.dom.style.alignItems = 'center';

			const label = new UIText( setting.label );
			label.dom.style.whiteSpace = 'normal';
			label.dom.style.overflowWrap = 'anywhere';
			row.add( label );
			row.dom.appendChild( makeInfoButton( setting.info ) );

			const control = makeSettingControl( setting, updateTrackingPresetSelection );
			row.add( control );
			groupElement.appendChild( row.dom );
			settingControls.push( { setting, control } );

		}

		appPanel.dom.appendChild( groupElement );

	}

	updateTrackingPresetSelection();

	const resetSettingsButton = new UIButton( 'Reset QR Settings' );
	resetSettingsButton.setMarginBottom( '10px' );
	resetSettingsButton.onClick( () => {

		const configValues = [];

		for ( const { setting, control } of settingControls ) {

			setControlValue( control, setting, setting.defaultValue );
			configValues.push( getQRCodeSettingConfigKey( setting ), setting.defaultValue );

		}

		config.setKey( ...configValues );
		updateTrackingPresetSelection();

	} );
	appPanel.add( resetSettingsButton );

	// Show or hide the text field when the checkbox changes, and keep the
	// shared setting synchronized with the checkbox's boolean value. Turning it on
	// fills an empty field with the Current QR Code Info; text the user typed is
	// kept, so turning it off and on again does not overwrite it.
	trackingCheckbox.onChange( function () {

		trackSpecificQRCode = this.getValue();

		if ( trackSpecificQRCode && !hasQRCodeInfoOverride() ) {

			qrCodeInfo = getCurrentQRCodeContent();
			qrCodeInfoInput.setValue( qrCodeInfo );

		}

		qrCodeInfoSection.setDisplay( trackSpecificQRCode ? 'block' : 'none' );
		updateTrackedQRCodeText();
		commitQRCodeState();

	} );

	async function syncActiveQRCodeState( markerSystemId ) {

		if ( markerSystemId !== undefined && markerSystemId !== 'qr' ) return;

		const state = getMarkerSystemState( 'qr' );

		if ( state === null ) {

			generatedQRCodeImageDataURL = '';
			generatedQRCodeContent = '';
			generatedCanvas = undefined;
			includeQRCodeInPublishedApp = false;
			trackSpecificQRCode = false;
			qrCodeInfo = '';
			generatedOutput.setDisplay( 'none' );
			saveQRCodeButton.setDisplay( 'none' );
			includePublishedQRCodeCheckbox.setValue( false );
			trackingCheckbox.setValue( false );
			qrCodeInfoInput.setValue( '' );
			qrCodeInfoSection.setDisplay( 'none' );
			logoLoadRequest ++;
			logoImage?.close();
			logoImage = undefined;
			logoBlob = undefined;
			logoFileName = '';
			logoSettings.setDisplay( 'none' );
			setLogoStatus( 'No logo selected.' );
			currentStaleText.setDisplay( 'none' );
			updateCurrentQRCodeDisplay();
			return;

		}

		// Saving a publish option on the AR App tab also dispatches
		// markerStateChanged. Only reload the generator controls when a different
		// QR image has become current (a project load or a new generation), so
		// edits on the generator tab that have not been generated yet are kept.
		const generatedImageChanged = state.imageDataURL !== generatedQRCodeImageDataURL;

		generatedQRCodeImageDataURL = state.imageDataURL;
		generatedQRCodeContent = state.content || '';
		includeQRCodeInPublishedApp = state.includeInPublishedApp === true;
		trackSpecificQRCode = state.trackSpecificQRCode === true;
		qrCodeInfo = state.qrCodeInfo || '';
		includePublishedQRCodeCheckbox.setValue( includeQRCodeInPublishedApp );
		trackingCheckbox.setValue( trackSpecificQRCode );
		if ( qrCodeInfoInput.getValue() !== qrCodeInfo ) qrCodeInfoInput.setValue( qrCodeInfo );
		qrCodeInfoSection.setDisplay( trackSpecificQRCode ? 'block' : 'none' );
		updateCurrentQRCodeDisplay();

		if ( !generatedImageChanged ) return;

		currentStaleText.setDisplay( 'none' );
		generatorInput.setValue( state.content || '' );
		generatorSize.setValue( state.size ?? 192 );
		generatorForegroundColor.setValue( state.foregroundColor || '#000000' );
		generatorBackgroundColor.setValue( state.backgroundColor || '#ffffff' );
		generatorCorrectionLevel.setValue( state.correctionLevel || 'H' );
		generatorQuietZone.setValue( state.quietZoneModules ?? 4 );
		generatorLogoSize.setValue( state.logoSize ?? 15 );
		generatorLogoFit.setValue( state.logoFit || 'contain' );
		generatorLogoPadding.setValue( state.logoPadding ?? 12 );
		generatorLogoRadius.setValue( state.logoRadius ?? 12 );

		qrCodePreview.clear();
		const restoredImage = document.createElement( 'img' );
		restoredImage.src = state.imageDataURL;
		restoredImage.alt = 'Restored generated QR Code';
		restoredImage.style.display = 'block';
		restoredImage.style.width = '100%';
		restoredImage.style.height = '100%';
		qrCodePreview.dom.appendChild( restoredImage );
		qrCodePreview.dom.style.width = `${state.previewPixelSize || state.size || 192}px`;
		qrCodePreview.dom.style.background = state.backgroundColor || '#ffffff';
		generatedOutput.setDisplay( 'block' );
		saveQRCodeButton.setDisplay( '' );
		saveQRCodeButton.setDisabled( false );
		qrCodePreview.setOpacity( '1' );
		generationStatus.setValue( 'Restored the last successfully generated QR Code.' );
		generationStatus.setColor( '#888' );
		generationStatus.dom.style.fontWeight = 'normal';

		if ( state.logoBlob instanceof Blob && state.logoBlob !== logoBlob && typeof createImageBitmap === 'function' ) {

			const request = ++ logoLoadRequest;
			const restoredLogoImage = await createImageBitmap( state.logoBlob );

			if ( request !== logoLoadRequest ) {

				restoredLogoImage.close();
				return;

			}

			logoImage?.close();
			logoImage = restoredLogoImage;
			logoBlob = state.logoBlob;
			logoFileName = state.logoFileName || 'Restored logo';
			logoSettings.setDisplay( 'block' );
			logoStatus.dom.title = logoFileName;
			setLogoStatus( `Restored: ${logoFileName}.` );

		} else if ( !( state.logoBlob instanceof Blob ) ) {

			logoLoadRequest ++;
			logoImage?.close();
			logoImage = undefined;
			logoBlob = undefined;
			logoFileName = '';
			logoSettings.setDisplay( 'none' );
			logoStatus.dom.title = '';
			setLogoStatus( 'No logo selected.' );

		}

	}

	editor.signals.markerStateChanged.add( function ( markerSystemId ) {

		syncActiveQRCodeState( markerSystemId ).catch( function ( error ) {

			console.error( '[QR Code Generator] Unable to restore active marker state.', error );

		} );

	} );

	syncActiveQRCodeState( 'qr' ).catch( function ( error ) {

		console.error( '[QR Code Generator] Unable to initialize active marker state.', error );

	} );

	// Sidebar.js uses this returned element as the contents of the sidebar tab.
	return container;

}

// Export the panel constructor for Sidebar.js and the getter for publishing.
export { SidebarQRCodeGenerator, getTrackedQRCodeData, getQRCodeImageForPublishing };
