function showWebGLSupportError() {

	const container = document.createElement( 'main' );
	container.id = 'webgl-error';
	container.setAttribute( 'role', 'alert' );

	const title = document.createElement( 'h1' );
	title.textContent = 'WebGL is unavailable';
	container.appendChild( title );

	const summary = document.createElement( 'p' );
	summary.textContent = 'AREditor requires WebGL, but this browser could not create a WebGL context.';
	container.appendChild( summary );

	const instructions = document.createElement( 'ol' );
	const steps = [
		'Open AREditor in a current desktop version of Chrome, Firefox, or Safari instead of a sandboxed or embedded browser.',
		'Enable hardware acceleration in the browser settings, then fully restart the browser.',
		'Check the browser GPU diagnostics to confirm that WebGL is enabled and not blocked.'
	];

	for ( const step of steps ) {

		const item = document.createElement( 'li' );
		item.textContent = step;
		instructions.appendChild( item );

	}

	container.appendChild( instructions );
	document.body.appendChild( container );

}

function ensureWebGLSupport() {

	const canvas = document.createElement( 'canvas' );

	try {

		const context = canvas.getContext( 'webgl2' ) ||
			canvas.getContext( 'webgl' ) ||
			canvas.getContext( 'experimental-webgl' );

		if ( context !== null ) return true;

	} catch ( error ) {

		console.error( 'AREditor: WebGL capability check failed.', error );

	}

	showWebGLSupportError();
	return false;

}

export { ensureWebGLSupport };
