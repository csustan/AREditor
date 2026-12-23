const QR_CODE_CONFIG_KEY_PREFIX = 'project/arQRCodeApp/';
const QR_CODE_RENDER_SETTINGS_VERSION_KEY = QR_CODE_CONFIG_KEY_PREFIX + 'settingsVersion';
// This schema revision is stored in editor config; increment it when adding a
// migration so older or unversioned settings are upgraded once and marked current.
const QR_CODE_RENDER_SETTINGS_VERSION = 5;
const LEGACY_QR_MODEL_SCALE_DEFAULT = 260.65;
const DEFAULT_QR_SIZE_MILLIS = 95;
const LEGACY_QR_SIZE_MILLIS_DEFAULT = 1000;
const DEFAULT_QR_CAMERA_FAR = 100000;
const LEGACY_QR_CAMERA_FAR_DEFAULT = 10000;
const DEFAULT_QR_MAX_CAMERA_SIZE = 1200;
const LEGACY_QR_MAX_CAMERA_SIZE_DEFAULT = 960;
const DEFAULT_QR_SIZE_BASED_SCALING_ENABLED = true;
const LEGACY_QR_SIZE_BASED_SCALING_ENABLED_DEFAULT = false;
const DEFAULT_QR_SIZE_SCALING_SMOOTHING = 1;
const LEGACY_QR_SIZE_SCALING_SMOOTHING_DEFAULT = 0.25;
const DEFAULT_QR_SIZE_SCALING_MIN_MULTIPLIER = 0.1;
const LEGACY_QR_SIZE_SCALING_MIN_MULTIPLIER_DEFAULT = 0.25;
const DEFAULT_QR_SIZE_SCALING_MAX_MULTIPLIER = 10;
const LEGACY_QR_SIZE_SCALING_MAX_MULTIPLIER_DEFAULT = 2;

const QR_CODE_RENDER_SETTING_GROUPS = [
	{
		title: 'Tracking',
		description: 'Controls how often the camera searches for the QR code and how long your artwork holds its last position when detection briefly drops.',
		open: true,
		settings: [
			{
				path: [ 'tracking', 'qrSizeMillis' ],
				label: 'QR Size',
				type: 'number',
				defaultValue: DEFAULT_QR_SIZE_MILLIS,
				min: 1,
				max: 100000,
				step: 10,
				precision: 0,
				info: 'Assumed printed QR symbol width in millimeters. This calibrates POSIT pose estimation and Editor App JSON scale; one camera cannot distinguish a physically larger QR from the same QR being closer.'
			},
			{
				path: [ 'tracking', 'qrLostGraceMs' ],
				label: 'Lost Grace (ms)',
				type: 'number',
				defaultValue: 200,
				min: 0,
				max: 60000,
				step: 10,
				precision: 0,
				info: 'Time the overlay remains visible after the QR code disappears from view.'
			},
			{
				path: [ 'tracking', 'scanIntervalMs' ],
				label: 'Scan Interval (ms)',
				type: 'number',
				defaultValue: 0,
				min: 0,
				max: 10000,
				step: 1,
				precision: 0,
				info: 'Minimum delay between QR decode attempts. Zero attempts a decode every frame.'
			},
			{
				path: [ 'tracking', 'poseUpdateIntervalMs' ],
				label: 'Pose Interval (ms)',
				type: 'number',
				defaultValue: 0,
				min: 0,
				max: 10000,
				step: 1,
				precision: 0,
				info: 'Minimum delay between visible pose updates. Zero applies every decoded frame.'
			},
			{
				path: [ 'tracking', 'detectionConfidenceHoldMs' ],
				label: 'Detection Hold (ms)',
				type: 'number',
				defaultValue: 1500,
				min: 0,
				max: 60000,
				step: 10,
				precision: 0,
				info: 'Time the last good pose is retained across missed decode frames before the overlay is hidden. Longer holds reduce flicker but can leave a stale pose visible.'
			},
			{
				path: [ 'tracking', 'maxCameraSize' ],
				label: 'Max Camera Size',
				type: 'number',
				defaultValue: DEFAULT_QR_MAX_CAMERA_SIZE,
				min: 64,
				max: 8192,
				step: 1,
				precision: 0,
				info: 'Maximum camera dimension used for QR decoding. Lower values can improve performance at the cost of detail.'
			}
		]
	},
	{
		title: 'Camera',
		description: 'Shapes the virtual lens and visible depth range used to frame your 3D artwork in the published AR view.',
		settings: [
			{
				path: [ 'render', 'camera', 'fov' ],
				label: 'Field of View',
				type: 'number',
				defaultValue: 75,
				min: 1,
				max: 179,
				step: 1,
				precision: 0,
				info: 'Perspective camera field of view in degrees. Higher values show a wider view.'
			},
			{
				path: [ 'render', 'camera', 'near' ],
				label: 'Near Plane',
				type: 'number',
				defaultValue: 1,
				min: 0.001,
				max: 100000,
				step: 0.1,
				precision: 3,
				info: 'Closest distance rendered by the perspective camera. Objects nearer than this are clipped.'
			},
			{
				path: [ 'render', 'camera', 'far' ],
				label: 'Far Plane',
				type: 'number',
				defaultValue: DEFAULT_QR_CAMERA_FAR,
				min: 0.01,
				max: 10000000,
				step: 10,
				precision: 2,
				info: 'Maximum camera-space depth rendered by the perspective camera. The default is 100000 tracking units; this clips depth, not model width.'
			},
			{
				path: [ 'render', 'camera', 'z' ],
				label: 'Camera Z',
				type: 'number',
				defaultValue: 1000,
				step: 10,
				precision: 2,
				info: 'Initial camera position on the Z axis before tracked pose updates are applied.'
			}
		]
	},
	{
		title: 'Model',
		description: 'Controls how your exported artwork is interpreted, sized, oriented, and anchored to the QR code surface.',
		settings: [
			{
				path: [ 'render', 'model', 'jsonMode' ],
				label: 'JSON Mode',
				type: 'select',
				defaultValue: 'auto',
				options: { auto: 'Auto', object: 'Object', legacy: 'Legacy' },
				info: 'Loader mode for JSON models. Auto detects editor/app JSON versus the legacy JSON format.'
			},
			{
				path: [ 'render', 'model', 'modelUnitScale' ],
				label: 'Model Unit Scale',
				type: 'number',
				defaultValue: 1,
				min: 0.0001,
				max: 1000000,
				step: 0.1,
				precision: 4,
				info: 'Unit multiplier applied before Model Scale. For Editor App JSON, 1 means one editor unit is one QR-preview width.'
			},
			{
				path: [ 'render', 'model', 'scale' ],
				label: 'Model Scale',
				type: 'number',
				defaultValue: 1,
				min: 0.0001,
				max: 1000000,
				step: 0.1,
				precision: 4,
				info: 'Additional uniform multiplier after unit conversion. For Editor App JSON, 1 preserves its ratio to the Editor QR preview.'
			},
			{
				path: [ 'render', 'model', 'placement', 'mode' ],
				label: 'Placement Mode',
				type: 'select',
				defaultValue: 'origin',
				options: { bbox: 'Bounds', origin: 'Origin', originXY_bboxZ: 'Origin XY' },
				info: 'Origin attaches the authored model pivot to the QR center. Bounds and Origin XY provide automatic bounding-box anchoring when needed.'
			},
			{
				path: [ 'render', 'model', 'placement', 'bboxZFace' ],
				label: 'Bounding Box Z Face',
				type: 'select',
				defaultValue: 'min',
				options: { max: 'Max', min: 'Min' },
				info: 'For editor App JSON and Y-up GLB models, Min anchors the base to the marker after axis correction. Choose Max for the opposite face or a reversed up axis.'
			},
			{
				path: [ 'render', 'model', 'positionOffset', 'x' ],
				label: 'Position X',
				type: 'number',
				defaultValue: 0,
				step: 1,
				precision: 3,
				info: 'Additional X position offset applied on top of the tracked QR pose.'
			},
			{
				path: [ 'render', 'model', 'positionOffset', 'y' ],
				label: 'Position Y',
				type: 'number',
				defaultValue: 0,
				step: 1,
				precision: 3,
				info: 'Additional Y position offset applied on top of the tracked QR pose.'
			},
			{
				path: [ 'render', 'model', 'positionOffset', 'z' ],
				label: 'Position Z',
				type: 'number',
				defaultValue: 0,
				step: 1,
				precision: 3,
				info: 'Additional Z position offset applied on top of the tracked QR pose.'
			},
			{
				path: [ 'render', 'model', 'rotationOffset', 'x' ],
				label: 'Rotation X',
				type: 'number',
				defaultValue: 0,
				step: 0.01,
				precision: 5,
				info: 'Additional X-axis rotation in radians. For example, -1.5708 is approximately -90 degrees.'
			},
			{
				path: [ 'render', 'model', 'rotationOffset', 'y' ],
				label: 'Rotation Y',
				type: 'number',
				defaultValue: 0,
				step: 0.01,
				precision: 5,
				info: 'Additional Y-axis rotation in radians applied on top of the tracked pose.'
			},
			{
				path: [ 'render', 'model', 'rotationOffset', 'z' ],
				label: 'Rotation Z',
				type: 'number',
				defaultValue: 0,
				step: 0.01,
				precision: 5,
				info: 'Additional Z-axis rotation in radians applied on top of the tracked pose.'
			}
		]
	},
	{
		title: 'Visibility and Scale',
		description: 'Controls how the artwork appears and disappears, and how smoothly its displayed size responds to tracking changes.',
		settings: [
			{
				path: [ 'render', 'model', 'fadeEnabled' ],
				label: 'Fade Enabled',
				type: 'boolean',
				defaultValue: false,
				info: 'Master switch for gradual visibility fading. When disabled, the model shows and hides immediately.'
			},
			{
				path: [ 'render', 'model', 'fadeDelayMs' ],
				label: 'Fade Delay (ms)',
				type: 'number',
				defaultValue: 700,
				min: 0,
				max: 60000,
				step: 10,
				precision: 0,
				info: 'Delay after the last good detection before fade-out begins.'
			},
			{
				path: [ 'render', 'model', 'fadeDurationMs' ],
				label: 'Fade Duration (ms)',
				type: 'number',
				defaultValue: 450,
				min: 0,
				max: 60000,
				step: 10,
				precision: 0,
				info: 'Time required for fade-out to complete after it starts.'
			},
			{
				path: [ 'render', 'model', 'visibilityLerp', 'enabled' ],
				label: 'Visibility Lerp',
				type: 'boolean',
				defaultValue: true,
				info: 'Interpolates model visibility instead of changing it instantly when fading is active.'
			},
			{
				path: [ 'render', 'model', 'visibilityLerp', 'factor' ],
				label: 'Visibility Factor',
				type: 'number',
				defaultValue: 0.08,
				min: 0,
				max: 1,
				step: 0.01,
				precision: 3,
				info: 'Visibility interpolation amount per update. Lower values fade more slowly; 1 applies immediately.'
			},
			{
				path: [ 'render', 'model', 'scaleSmoothing', 'enabled' ],
				label: 'Scale Smoothing',
				type: 'boolean',
				defaultValue: false,
				info: 'Smooths the final rendered scale after all scale multipliers have been combined.'
			},
			{
				path: [ 'render', 'model', 'scaleSmoothing', 'factor' ],
				label: 'Scale Smooth Factor',
				type: 'number',
				defaultValue: 0.2,
				min: 0,
				max: 1,
				step: 0.01,
				precision: 3,
				info: 'Scale interpolation amount per update. Lower values are steadier; 1 applies scale changes immediately.'
			}
		]
	},
	{
		title: 'Material and Cube',
		description: 'Sets the fallback material appearance and the dimensions of the placeholder cube used when the runtime needs them.',
		settings: [
			{
				path: [ 'render', 'model', 'material', 'color' ],
				label: 'Material Color',
				type: 'color',
				defaultValue: 13421772,
				info: 'Base color applied to model meshes when the runtime material fallback is used.'
			},
			{
				path: [ 'render', 'model', 'material', 'specular' ],
				label: 'Specular Color',
				type: 'color',
				defaultValue: 2236962,
				info: 'Color of specular highlights on the runtime fallback material.'
			},
			{
				path: [ 'render', 'model', 'material', 'shininess' ],
				label: 'Shininess',
				type: 'number',
				defaultValue: 30,
				min: 0,
				max: 1000,
				step: 1,
				precision: 1,
				info: 'Specular intensity of the fallback material. Higher values create tighter highlights.'
			},
			{
				path: [ 'render', 'model', 'material', 'debugWireframe' ],
				label: 'Debug Wireframe',
				type: 'boolean',
				defaultValue: false,
				info: 'Draws model meshes as wireframes for visibility and geometry debugging.'
			},
			{
				path: [ 'render', 'cube', 'width' ],
				label: 'Cube Width',
				type: 'number',
				defaultValue: 400,
				min: 0,
				step: 1,
				precision: 2,
				info: 'Width of the fallback cube in scene units.'
			},
			{
				path: [ 'render', 'cube', 'height' ],
				label: 'Cube Height',
				type: 'number',
				defaultValue: 400,
				min: 0,
				step: 1,
				precision: 2,
				info: 'Height of the fallback cube in scene units.'
			},
			{
				path: [ 'render', 'cube', 'depth' ],
				label: 'Cube Depth',
				type: 'number',
				defaultValue: 400,
				min: 0,
				step: 1,
				precision: 2,
				info: 'Depth of the fallback cube in scene units.'
			}
		]
	},
	{
		title: 'Lighting and Text',
		description: 'Adjusts the default light for your artwork and the optional 3D label that can display the detected QR code data.',
		settings: [
			{
				path: [ 'render', 'light', 'x' ],
				label: 'Light X',
				type: 'number',
				defaultValue: -20,
				step: 1,
				precision: 2,
				info: 'X position of the default point light.'
			},
			{
				path: [ 'render', 'light', 'y' ],
				label: 'Light Y',
				type: 'number',
				defaultValue: 200,
				step: 1,
				precision: 2,
				info: 'Y position of the default point light.'
			},
			{
				path: [ 'render', 'light', 'z' ],
				label: 'Light Z',
				type: 'number',
				defaultValue: 1000,
				step: 1,
				precision: 2,
				info: 'Z position of the default point light.'
			},
			{
				path: [ 'render', 'light', 'intensity' ],
				label: 'Light Intensity',
				type: 'number',
				defaultValue: 1,
				min: 0,
				max: 100,
				step: 0.1,
				precision: 3,
				info: 'Intensity of the default point light used when model files do not provide lights.'
			},
			{
				path: [ 'render', 'text', 'enabled' ],
				label: 'QR Text Enabled',
				type: 'boolean',
				defaultValue: false,
				info: 'Displays the decoded QR data as a 3D text label above the tracked model.'
			},
			{
				path: [ 'render', 'text', 'yOffset' ],
				label: 'Text Y Offset',
				type: 'number',
				defaultValue: -400,
				step: 1,
				precision: 2,
				info: 'Vertical offset of the QR text label relative to the tracked object.'
			},
			{
				path: [ 'render', 'text', 'zOffset' ],
				label: 'Text Z Offset',
				type: 'number',
				defaultValue: 50,
				step: 1,
				precision: 2,
				info: 'Depth offset of the QR text label relative to the tracked object.'
			}
		]
	},
	{
		title: 'Pose',
		description: 'Tunes how camera tracking becomes the artwork\'s position and rotation, including sensitivity, depth response, and jitter limits.',
		settings: [
			{
				path: [ 'pose', 'translationScaleX' ],
				label: 'Translation Scale X',
				type: 'number',
				defaultValue: 2,
				min: 0.001,
				max: 10000,
				step: 0.1,
				precision: 4,
				info: 'Divisor for X translation. Lower values make horizontal motion more sensitive.'
			},
			{
				path: [ 'pose', 'translationScaleY' ],
				label: 'Translation Scale Y',
				type: 'number',
				defaultValue: 2,
				min: 0.001,
				max: 10000,
				step: 0.1,
				precision: 4,
				info: 'Divisor for Y translation. Lower values make vertical motion more sensitive.'
			},
			{
				path: [ 'pose', 'zReference' ],
				label: 'Z Reference',
				type: 'number',
				defaultValue: 4500,
				step: 10,
				precision: 2,
				info: 'Reference depth used to remap POSIT depth into scene Z coordinates.'
			},
			{
				path: [ 'pose', 'zScale' ],
				label: 'Z Scale',
				type: 'number',
				defaultValue: 7,
				min: 0.001,
				max: 10000,
				step: 0.1,
				precision: 4,
				info: 'Divisor for depth conversion. Higher values reduce visible Z movement.'
			},
			{
				path: [ 'pose', 'farDepthCompensation' ],
				label: 'Far Depth Comp.',
				type: 'number',
				defaultValue: 0,
				step: 0.01,
				precision: 4,
				info: 'Legacy depth compensation. Leave at zero when size-based scaling is enabled.'
			},
			{
				path: [ 'pose', 'translationDeadzone' ],
				label: 'Translation Deadzone',
				type: 'number',
				defaultValue: 0,
				min: 0,
				step: 0.01,
				precision: 4,
				info: 'Ignores per-update translation changes below this scene-unit threshold. X/Y are converted to screen pixels at the tracked depth.'
			},
			{
				path: [ 'pose', 'maxPositionStep' ],
				label: 'Max Position Step',
				type: 'number',
				defaultValue: 0,
				min: 0,
				step: 0.1,
				precision: 4,
				info: 'Largest scene-unit translation jump per update. X/Y are converted at the tracked depth; zero disables clamping.'
			},
			{
				path: [ 'pose', 'maxRotationStep' ],
				label: 'Max Rotation Step',
				type: 'number',
				defaultValue: 0,
				min: 0,
				step: 0.01,
				precision: 5,
				info: 'Largest allowed rotation jump in radians per update. Zero disables rotation clamping.'
			},
			{
				path: [ 'pose', 'rotationPrecision' ],
				label: 'Rotation Precision',
				type: 'number',
				defaultValue: 100,
				min: 1,
				max: 100000,
				step: 1,
				precision: 0,
				info: 'Rotation rounding factor. A value of 100 rounds rotations to two decimal places.'
			},
			{
				path: [ 'pose', 'rotationDeadzone' ],
				label: 'Rotation Deadzone',
				type: 'number',
				defaultValue: 0.3,
				min: 0,
				step: 0.01,
				precision: 4,
				info: 'Ignores rotation values below this threshold to reduce visible jitter.'
			}
		]
	},
	{
		title: 'Marker-Relative Scaling',
		description: 'Preserves the visual model-to-QR ratio by converting the detected QR width from pixels into scene units at the model\'s rendered depth.',
		settings: [
			{
				path: [ 'pose', 'sizeBasedScaling', 'enabled' ],
				label: 'Enabled',
				type: 'boolean',
				defaultValue: DEFAULT_QR_SIZE_BASED_SCALING_ENABLED,
				info: 'Keeps the rendered model proportional to the detected QR footprint. Absolute pose still assumes the printed width configured by QR Size.'
			},
			{
				path: [ 'pose', 'sizeBasedScaling', 'smoothingFactor' ],
				label: 'Smoothing Factor',
				type: 'number',
				defaultValue: DEFAULT_QR_SIZE_SCALING_SMOOTHING,
				min: 0,
				max: 1,
				step: 0.01,
				precision: 3,
				info: 'Blend amount for marker-relative scale updates. One applies each measurement immediately; lower values reduce jitter but add lag.'
			},
			{
				path: [ 'pose', 'sizeBasedScaling', 'minMultiplier' ],
				label: 'Minimum Multiplier',
				type: 'number',
				defaultValue: DEFAULT_QR_SIZE_SCALING_MIN_MULTIPLIER,
				min: 0,
				step: 0.01,
				precision: 4,
				info: 'Lower clamp for the dynamic scale multiplier.'
			},
			{
				path: [ 'pose', 'sizeBasedScaling', 'maxMultiplier' ],
				label: 'Maximum Multiplier',
				type: 'number',
				defaultValue: DEFAULT_QR_SIZE_SCALING_MAX_MULTIPLIER,
				min: 0,
				step: 0.01,
				precision: 4,
				info: 'Upper clamp for the dynamic scale multiplier.'
			}
		]
	},
	{
		title: 'Pose Smoothing',
		description: 'Balances stability and responsiveness for movement and rotation, either overall or separately on each axis.',
		settings: [
			{
				path: [ 'pose', 'smoothing', 'enabled' ],
				label: 'Position Smoothing',
				type: 'boolean',
				defaultValue: true,
				info: 'Enables interpolation smoothing for tracked position and rotation.'
			},
			{
				path: [ 'pose', 'smoothing', 'factor' ],
				label: 'Position Factor',
				type: 'number',
				defaultValue: 0.25,
				min: 0,
				max: 1,
				step: 0.01,
				precision: 3,
				info: 'Shared smoothing blend per frame. Lower values are smoother but introduce more lag.'
			},
			{
				path: [ 'pose', 'axisSmoothing', 'enabled' ],
				label: 'Per-Axis Position',
				type: 'boolean',
				defaultValue: false,
				info: 'Uses separate X, Y, and Z position smoothing factors instead of the shared factor.'
			},
			{
				path: [ 'pose', 'axisSmoothing', 'xFactor' ],
				label: 'Position X Factor',
				type: 'number',
				defaultValue: 0.15,
				min: 0,
				max: 1,
				step: 0.01,
				precision: 3,
				info: 'X-axis position smoothing amount when per-axis position smoothing is enabled.'
			},
			{
				path: [ 'pose', 'axisSmoothing', 'yFactor' ],
				label: 'Position Y Factor',
				type: 'number',
				defaultValue: 0.15,
				min: 0,
				max: 1,
				step: 0.01,
				precision: 3,
				info: 'Y-axis position smoothing amount when per-axis position smoothing is enabled.'
			},
			{
				path: [ 'pose', 'axisSmoothing', 'zFactor' ],
				label: 'Position Z Factor',
				type: 'number',
				defaultValue: 0.1,
				min: 0,
				max: 1,
				step: 0.01,
				precision: 3,
				info: 'Z-axis position smoothing amount when per-axis position smoothing is enabled.'
			},
			{
				path: [ 'pose', 'rotationSmoothing', 'enabled' ],
				label: 'Rotation Smoothing',
				type: 'boolean',
				defaultValue: true,
				info: 'Enables separate rotation smoothing so spin can be calmer than translation.'
			},
			{
				path: [ 'pose', 'rotationSmoothing', 'factor' ],
				label: 'Rotation Factor',
				type: 'number',
				defaultValue: 0.1,
				min: 0,
				max: 1,
				step: 0.01,
				precision: 3,
				info: 'Rotation smoothing blend per frame. Lower values produce calmer but slower rotation.'
			},
			{
				path: [ 'pose', 'rotationAxisSmoothing', 'enabled' ],
				label: 'Per-Axis Rotation',
				type: 'boolean',
				defaultValue: false,
				info: 'Uses separate X, Y, and Z rotation smoothing factors.'
			},
			{
				path: [ 'pose', 'rotationAxisSmoothing', 'xFactor' ],
				label: 'Rotation X Factor',
				type: 'number',
				defaultValue: 0.04,
				min: 0,
				max: 1,
				step: 0.01,
				precision: 3,
				info: 'X-axis rotation smoothing amount when per-axis rotation smoothing is enabled.'
			},
			{
				path: [ 'pose', 'rotationAxisSmoothing', 'yFactor' ],
				label: 'Rotation Y Factor',
				type: 'number',
				defaultValue: 0.04,
				min: 0,
				max: 1,
				step: 0.01,
				precision: 3,
				info: 'Y-axis rotation smoothing amount when per-axis rotation smoothing is enabled.'
			},
			{
				path: [ 'pose', 'rotationAxisSmoothing', 'zFactor' ],
				label: 'Rotation Z Factor',
				type: 'number',
				defaultValue: 0.03,
				min: 0,
				max: 1,
				step: 0.01,
				precision: 3,
				info: 'Z-axis rotation smoothing amount when per-axis rotation smoothing is enabled.'
			}
		]
	},
	{
		title: 'Performance Fallback',
		description: 'Defines a lighter camera and detection mode that can activate on slower devices to keep the AR experience responsive.',
		settings: [
			{
				path: [ 'arjs', 'qrPoseBridge', 'performanceFallback', 'enabled' ],
				label: 'Enabled',
				type: 'boolean',
				defaultValue: true,
				info: 'Automatically lowers camera and detection settings when frame rate remains below the threshold.'
			},
			{
				path: [ 'arjs', 'qrPoseBridge', 'performanceFallback', 'minFps' ],
				label: 'Minimum FPS',
				type: 'number',
				defaultValue: 20,
				min: 1,
				max: 240,
				step: 1,
				precision: 0,
				info: 'Frame-rate threshold below which the performance fallback may activate.'
			},
			{
				path: [ 'arjs', 'qrPoseBridge', 'performanceFallback', 'lowFpsDurationMs' ],
				label: 'Low FPS Time (ms)',
				type: 'number',
				defaultValue: 3000,
				min: 0,
				max: 60000,
				step: 100,
				precision: 0,
				info: 'Time the measured frame rate must remain low before fallback settings are applied.'
			},
			{
				path: [ 'arjs', 'qrPoseBridge', 'performanceFallback', 'sourceWidth' ],
				label: 'Source Width',
				type: 'number',
				defaultValue: 960,
				min: 1,
				max: 8192,
				step: 1,
				precision: 0,
				info: 'Camera capture width used after the performance fallback activates.'
			},
			{
				path: [ 'arjs', 'qrPoseBridge', 'performanceFallback', 'sourceHeight' ],
				label: 'Source Height',
				type: 'number',
				defaultValue: 540,
				min: 1,
				max: 8192,
				step: 1,
				precision: 0,
				info: 'Camera capture height used after the performance fallback activates.'
			},
			{
				path: [ 'arjs', 'qrPoseBridge', 'performanceFallback', 'displayWidth' ],
				label: 'Display Width',
				type: 'number',
				defaultValue: 960,
				min: 1,
				max: 8192,
				step: 1,
				precision: 0,
				info: 'Target ARToolkit display width used after the performance fallback activates.'
			},
			{
				path: [ 'arjs', 'qrPoseBridge', 'performanceFallback', 'displayHeight' ],
				label: 'Display Height',
				type: 'number',
				defaultValue: 540,
				min: 1,
				max: 8192,
				step: 1,
				precision: 0,
				info: 'Target ARToolkit display height used after the performance fallback activates.'
			},
			{
				path: [ 'arjs', 'qrPoseBridge', 'performanceFallback', 'canvasWidth' ],
				label: 'Canvas Width',
				type: 'number',
				defaultValue: 960,
				min: 1,
				max: 8192,
				step: 1,
				precision: 0,
				info: 'ARToolkit processing-canvas width used after the performance fallback activates.'
			},
			{
				path: [ 'arjs', 'qrPoseBridge', 'performanceFallback', 'canvasHeight' ],
				label: 'Canvas Height',
				type: 'number',
				defaultValue: 540,
				min: 1,
				max: 8192,
				step: 1,
				precision: 0,
				info: 'ARToolkit processing-canvas height used after the performance fallback activates.'
			},
			{
				path: [ 'arjs', 'qrPoseBridge', 'performanceFallback', 'maxDetectionRate' ],
				label: 'Max Detection Rate',
				type: 'number',
				defaultValue: 30,
				min: 1,
				max: 240,
				step: 1,
				precision: 0,
				info: 'Maximum QR detection attempts per second after fallback activates.'
			},
			{
				path: [ 'arjs', 'qrPoseBridge', 'performanceFallback', 'qrMaxCameraSize' ],
				label: 'QR Max Camera Size',
				type: 'number',
				defaultValue: 960,
				min: 64,
				max: 8192,
				step: 1,
				precision: 0,
				info: 'Maximum QR decode dimension used after fallback downscaling.'
			}
		]
	}
];

const QR_CODE_TRACKING_PRESET_SETTING_PATHS = Object.freeze( [
	'tracking/qrLostGraceMs',
	'tracking/scanIntervalMs',
	'tracking/poseUpdateIntervalMs',
	'tracking/detectionConfidenceHoldMs',
	'tracking/maxCameraSize',
	'render/model/fadeEnabled',
	'render/model/fadeDelayMs',
	'render/model/fadeDurationMs',
	'render/model/visibilityLerp/factor',
	'render/model/scaleSmoothing/enabled',
	'render/model/scaleSmoothing/factor',
	'pose/translationDeadzone',
	'pose/rotationPrecision',
	'pose/rotationDeadzone',
	'pose/sizeBasedScaling/smoothingFactor',
	'pose/smoothing/enabled',
	'pose/smoothing/factor',
	'pose/axisSmoothing/enabled',
	'pose/rotationSmoothing/enabled',
	'pose/rotationSmoothing/factor',
	'pose/rotationAxisSmoothing/enabled'
] );

function getQRCodeRenderSettingByPath( path ) {

	return QR_CODE_RENDER_SETTING_GROUPS
		.flatMap( ( group ) => group.settings )
		.find( ( setting ) => setting.path.join( '/' ) === path );

}

function createQRCodeTrackingPreset( id, label, description, overrides = {} ) {

	const values = {};

	for ( const path of Object.keys( overrides ) ) {

		if ( ! QR_CODE_TRACKING_PRESET_SETTING_PATHS.includes( path ) ) {

			throw new Error( `QR Code tracking preset overrides an unmanaged setting: ${path}` );

		}

	}

	for ( const path of QR_CODE_TRACKING_PRESET_SETTING_PATHS ) {

		const setting = getQRCodeRenderSettingByPath( path );

		if ( setting === undefined ) {

			throw new Error( `Unknown QR Code tracking preset setting: ${path}` );

		}

		const value = Object.prototype.hasOwnProperty.call( overrides, path ) ? overrides[ path ] : setting.defaultValue;

		if ( setting.type === 'boolean' && typeof value !== 'boolean' ) {

			throw new Error( `QR Code tracking preset setting must be boolean: ${path}` );

		}

		if ( setting.type === 'number' &&
			( ! Number.isFinite( value ) || value < ( setting.min ?? - Infinity ) || value > ( setting.max ?? Infinity ) ) ) {

			throw new Error( `QR Code tracking preset setting is outside its allowed range: ${path}` );

		}

		values[ path ] = value;

	}

	return Object.freeze( {
		id,
		label,
		description,
		values: Object.freeze( values )
	} );

}

const QR_CODE_TRACKING_PRESETS = Object.freeze( [
	createQRCodeTrackingPreset(
		'default',
		'Default',
		'Balanced tracking for typical indoor use.'
	),
	createQRCodeTrackingPreset(
		'smooth',
		'Smooth / Stable',
		'Strong position, rotation, and scale smoothing minimizes visible jitter but adds some motion lag.',
		{
			'tracking/qrLostGraceMs': 1800,
			'tracking/detectionConfidenceHoldMs': 1800,
			'render/model/fadeEnabled': true,
			'render/model/fadeDelayMs': 1400,
			'render/model/fadeDurationMs': 500,
			'render/model/scaleSmoothing/enabled': true,
			'render/model/scaleSmoothing/factor': 0.12,
			'pose/translationDeadzone': 0.5,
			'pose/rotationPrecision': 50,
			'pose/rotationDeadzone': 0.4,
			'pose/sizeBasedScaling/smoothingFactor': 0.15,
			'pose/smoothing/factor': 0.12,
			'pose/rotationSmoothing/factor': 0.05
		}
	),
	createQRCodeTrackingPreset(
		'distance',
		'Long Distance',
		'Keeps more camera detail and tolerates intermittent detection when the QR code appears small in frame.',
		{
			'tracking/qrLostGraceMs': 2200,
			'tracking/detectionConfidenceHoldMs': 2200,
			'tracking/maxCameraSize': 2048,
			'render/model/fadeEnabled': true,
			'render/model/fadeDelayMs': 1700,
			'render/model/fadeDurationMs': 600,
			'render/model/scaleSmoothing/enabled': true,
			'render/model/scaleSmoothing/factor': 0.18,
			'pose/rotationDeadzone': 0.25,
			'pose/sizeBasedScaling/smoothingFactor': 0.2,
			'pose/smoothing/factor': 0.18,
			'pose/rotationSmoothing/factor': 0.08
		}
	),
	createQRCodeTrackingPreset(
		'bad-lighting',
		'Bad Lighting',
		'Uses more camera detail and holds the last good pose through decode misses caused by difficult lighting.',
		{
			'tracking/qrLostGraceMs': 2500,
			'tracking/detectionConfidenceHoldMs': 2500,
			'tracking/maxCameraSize': 1920,
			'render/model/fadeEnabled': true,
			'render/model/fadeDelayMs': 1900,
			'render/model/fadeDurationMs': 700,
			'render/model/scaleSmoothing/enabled': true,
			'render/model/scaleSmoothing/factor': 0.2,
			'pose/sizeBasedScaling/smoothingFactor': 0.25,
			'pose/smoothing/factor': 0.2,
			'pose/rotationSmoothing/factor': 0.08
		}
	),
	createQRCodeTrackingPreset(
		'small-code',
		'Small QR Codes',
		'Preserves camera resolution for physically small codes and smooths noisier corner estimates.',
		{
			'tracking/qrLostGraceMs': 1800,
			'tracking/detectionConfidenceHoldMs': 1800,
			'tracking/maxCameraSize': 2048,
			'render/model/fadeEnabled': true,
			'render/model/fadeDelayMs': 1400,
			'render/model/fadeDurationMs': 500,
			'render/model/scaleSmoothing/enabled': true,
			'render/model/scaleSmoothing/factor': 0.16,
			'pose/rotationDeadzone': 0.3,
			'pose/sizeBasedScaling/smoothingFactor': 0.18,
			'pose/smoothing/factor': 0.18,
			'pose/rotationSmoothing/factor': 0.07
		}
	),
	createQRCodeTrackingPreset(
		'large-code',
		'Large QR Codes',
		'Reduces decode cost for codes that already occupy plenty of the camera frame.',
		{
			'tracking/qrLostGraceMs': 1000,
			'tracking/scanIntervalMs': 33,
			'tracking/poseUpdateIntervalMs': 16,
			'tracking/detectionConfidenceHoldMs': 1000,
			'tracking/maxCameraSize': 960,
			'pose/sizeBasedScaling/smoothingFactor': 0.6,
			'pose/smoothing/factor': 0.35,
			'pose/rotationSmoothing/factor': 0.15
		}
	),
	createQRCodeTrackingPreset(
		'persistent',
		'Persistent Visibility',
		'Keeps the model on screen through several seconds of brief obstruction or missed detection.',
		{
			'tracking/qrLostGraceMs': 5000,
			'tracking/detectionConfidenceHoldMs': 5000,
			'render/model/fadeEnabled': true,
			'render/model/fadeDelayMs': 4000,
			'render/model/fadeDurationMs': 1200,
			'render/model/scaleSmoothing/enabled': true,
			'render/model/scaleSmoothing/factor': 0.2,
			'pose/sizeBasedScaling/smoothingFactor': 0.3,
			'pose/smoothing/factor': 0.2,
			'pose/rotationSmoothing/factor': 0.08
		}
	),
	createQRCodeTrackingPreset(
		'fast-response',
		'Fast Response',
		'Follows deliberate camera and QR movement quickly with less filtering and a short visibility hold.',
		{
			'tracking/qrLostGraceMs': 350,
			'tracking/detectionConfidenceHoldMs': 350,
			'render/model/fadeDelayMs': 250,
			'render/model/visibilityLerp/factor': 0.5,
			'pose/rotationPrecision': 200,
			'pose/rotationDeadzone': 0.08,
			'pose/sizeBasedScaling/smoothingFactor': 0.65,
			'pose/smoothing/factor': 0.6,
			'pose/rotationSmoothing/factor': 0.45
		}
	),
	createQRCodeTrackingPreset(
		'low-power',
		'Low-Power Device',
		'Reduces camera resolution and limits scan and pose update frequency to lower processing demand.',
		{
			'tracking/qrLostGraceMs': 1500,
			'tracking/scanIntervalMs': 100,
			'tracking/poseUpdateIntervalMs': 50,
			'tracking/detectionConfidenceHoldMs': 1500,
			'tracking/maxCameraSize': 720,
			'render/model/fadeEnabled': true,
			'render/model/fadeDelayMs': 1100,
			'render/model/fadeDurationMs': 500,
			'render/model/scaleSmoothing/enabled': true,
			'render/model/scaleSmoothing/factor': 0.3,
			'pose/sizeBasedScaling/smoothingFactor': 0.4,
			'pose/smoothing/factor': 0.3,
			'pose/rotationSmoothing/factor': 0.15
		}
	)
] );

function getQRCodeSettingConfigKey( setting ) {

	return QR_CODE_CONFIG_KEY_PREFIX + setting.path.join( '/' );

}

function migrateQRCodeRenderSettings( config ) {

	const currentVersion = Number( config.getKey( QR_CODE_RENDER_SETTINGS_VERSION_KEY ) );
	if ( Number.isFinite( currentVersion ) && currentVersion >= QR_CODE_RENDER_SETTINGS_VERSION ) return;

	const modelScaleKey = getQRCodeSettingConfigKey( { path: [ 'render', 'model', 'scale' ] } );
	const sizeBasedScalingKey = getQRCodeSettingConfigKey( { path: [ 'pose', 'sizeBasedScaling', 'enabled' ] } );
	const sizeScalingSmoothingKey = getQRCodeSettingConfigKey( { path: [ 'pose', 'sizeBasedScaling', 'smoothingFactor' ] } );
	const sizeScalingMinMultiplierKey = getQRCodeSettingConfigKey( { path: [ 'pose', 'sizeBasedScaling', 'minMultiplier' ] } );
	const sizeScalingMaxMultiplierKey = getQRCodeSettingConfigKey( { path: [ 'pose', 'sizeBasedScaling', 'maxMultiplier' ] } );
	const qrSizeKey = getQRCodeSettingConfigKey( { path: [ 'tracking', 'qrSizeMillis' ] } );
	const cameraFarKey = getQRCodeSettingConfigKey( { path: [ 'render', 'camera', 'far' ] } );
	const maxCameraSizeKey = getQRCodeSettingConfigKey( { path: [ 'tracking', 'maxCameraSize' ] } );
	const updates = [ QR_CODE_RENDER_SETTINGS_VERSION_KEY, QR_CODE_RENDER_SETTINGS_VERSION ];
	const storedModelScale = Number( config.getKey( modelScaleKey ) );
	const storedSizeScalingSmoothing = Number( config.getKey( sizeScalingSmoothingKey ) );
	const storedSizeScalingMinMultiplier = Number( config.getKey( sizeScalingMinMultiplierKey ) );
	const storedSizeScalingMaxMultiplier = Number( config.getKey( sizeScalingMaxMultiplierKey ) );
	const storedQrSize = Number( config.getKey( qrSizeKey ) );
	const storedCameraFar = Number( config.getKey( cameraFarKey ) );
	const storedMaxCameraSize = Number( config.getKey( maxCameraSizeKey ) );

	if ( Number.isFinite( storedModelScale ) &&
		Math.abs( storedModelScale - LEGACY_QR_MODEL_SCALE_DEFAULT ) < 0.000001 ) {

		updates.push( modelScaleKey, 1 );

	}

	if ( config.getKey( sizeBasedScalingKey ) === LEGACY_QR_SIZE_BASED_SCALING_ENABLED_DEFAULT ) {

		updates.push( sizeBasedScalingKey, DEFAULT_QR_SIZE_BASED_SCALING_ENABLED );

	}

	if ( Number.isFinite( storedSizeScalingSmoothing ) &&
		Math.abs( storedSizeScalingSmoothing - LEGACY_QR_SIZE_SCALING_SMOOTHING_DEFAULT ) < 0.000001 ) {

		updates.push( sizeScalingSmoothingKey, DEFAULT_QR_SIZE_SCALING_SMOOTHING );

	}

	if ( Number.isFinite( storedSizeScalingMinMultiplier ) &&
		Math.abs( storedSizeScalingMinMultiplier - LEGACY_QR_SIZE_SCALING_MIN_MULTIPLIER_DEFAULT ) < 0.000001 ) {

		updates.push( sizeScalingMinMultiplierKey, DEFAULT_QR_SIZE_SCALING_MIN_MULTIPLIER );

	}

	if ( Number.isFinite( storedSizeScalingMaxMultiplier ) &&
		Math.abs( storedSizeScalingMaxMultiplier - LEGACY_QR_SIZE_SCALING_MAX_MULTIPLIER_DEFAULT ) < 0.000001 ) {

		updates.push( sizeScalingMaxMultiplierKey, DEFAULT_QR_SIZE_SCALING_MAX_MULTIPLIER );

	}

	if ( Number.isFinite( storedQrSize ) &&
		Math.abs( storedQrSize - LEGACY_QR_SIZE_MILLIS_DEFAULT ) < 0.000001 ) {

		updates.push( qrSizeKey, DEFAULT_QR_SIZE_MILLIS );

	}

	if ( Number.isFinite( storedCameraFar ) &&
		Math.abs( storedCameraFar - LEGACY_QR_CAMERA_FAR_DEFAULT ) < 0.000001 ) {

		updates.push( cameraFarKey, DEFAULT_QR_CAMERA_FAR );

	}

	if ( Number.isFinite( storedMaxCameraSize ) &&
		Math.abs( storedMaxCameraSize - LEGACY_QR_MAX_CAMERA_SIZE_DEFAULT ) < 0.000001 ) {

		updates.push( maxCameraSizeKey, DEFAULT_QR_MAX_CAMERA_SIZE );

	}

	config.setKey( ...updates );

}

function getQRCodeRenderSettingValue( config, setting ) {

	migrateQRCodeRenderSettings( config );

	const configuredValue = config.getKey( getQRCodeSettingConfigKey( setting ) );

	if ( setting.type === 'boolean' ) {

		return typeof configuredValue === 'boolean' ? configuredValue : setting.defaultValue;

	}

	if ( setting.type === 'select' ) {

		return typeof configuredValue === 'string' && configuredValue in setting.options
			? configuredValue
			: setting.defaultValue;

	}

	const number = Number( configuredValue );
	return Number.isFinite( number ) ? number : setting.defaultValue;

}

function getQRCodeRenderSettingValues( config ) {

	return QR_CODE_RENDER_SETTING_GROUPS.flatMap( ( group ) => group.settings.map( ( setting ) => ( {
		path: setting.path,
		value: getQRCodeRenderSettingValue( config, setting )
	} ) ) );

}

function stripJSONComments( content ) {

	let result = '';
	let inString = false;
	let escaped = false;

	for ( let index = 0; index < content.length; index ++ ) {

		const character = content[ index ];
		const nextCharacter = content[ index + 1 ];

		if ( inString ) {

			result += character;

			if ( escaped ) escaped = false;
			else if ( character === '\\' ) escaped = true;
			else if ( character === '"' ) inString = false;

			continue;

		}

		if ( character === '"' ) {

			inString = true;
			result += character;
			continue;

		}

		if ( character === '/' && nextCharacter === '/' ) {

			while ( index < content.length && content[ index ] !== '\n' ) index ++;
			result += '\n';
			continue;

		}

		if ( character === '/' && nextCharacter === '*' ) {

			index += 2;

			while ( index < content.length && !( content[ index ] === '*' && content[ index + 1 ] === '/' ) ) {

				if ( content[ index ] === '\n' ) result += '\n';
				index ++;

			}

			index ++;
			continue;

		}

		result += character;

	}

	return result;

}

function setQRCodeRenderConfigValue( renderConfig, path, value ) {

	let target = renderConfig;

	for ( let index = 0; index < path.length - 1; index ++ ) {

		const key = path[ index ];

		if ( target[ key ] === null || typeof target[ key ] !== 'object' ) {

			throw new Error( `The QR tracker setting path "${path.join( '.' )}" was not found.` );

		}

		target = target[ key ];

	}

	const settingKey = path[ path.length - 1 ];

	if ( !Object.prototype.hasOwnProperty.call( target, settingKey ) ) {

		throw new Error( `The QR tracker setting path "${path.join( '.' )}" was not found.` );

	}

	target[ settingKey ] = value;

}

function createQRCodeRenderConfig( templateContent, settingValues, generatedValues ) {

	let renderConfig;

	try {

		renderConfig = JSON.parse( stripJSONComments( templateContent ) );

	} catch ( error ) {

		throw new Error( `Unable to parse the QR tracker render config: ${error.message}` );

	}

	for ( const setting of settingValues ) {

		setQRCodeRenderConfigValue( renderConfig, setting.path, setting.value );

	}

	setQRCodeRenderConfigValue( renderConfig, [ 'render', 'model', 'path' ], generatedValues.modelPath );
	setQRCodeRenderConfigValue( renderConfig, [ 'render', 'model', 'jsonMode' ], generatedValues.modelJSONMode );
	setQRCodeRenderConfigValue( renderConfig, [ 'render', 'pageTitle' ], generatedValues.pageTitle );
	setQRCodeRenderConfigValue(
		renderConfig,
		[ 'tracking', 'trackMatchingQRCodeData' ],
		generatedValues.trackMatchingQRCodeData
	);

	return JSON.stringify( renderConfig, null, '\t' ) + '\n';

}

export {
	QR_CODE_RENDER_SETTING_GROUPS,
	QR_CODE_TRACKING_PRESETS,
	QR_CODE_TRACKING_PRESET_SETTING_PATHS,
	getQRCodeSettingConfigKey,
	getQRCodeRenderSettingValue,
	getQRCodeRenderSettingValues,
	createQRCodeRenderConfig
};