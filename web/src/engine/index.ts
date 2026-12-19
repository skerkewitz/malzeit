export {
  createEngine,
  PICTURE_FILE_TYPES,
  SHOW_ALL_MARGIN,
  TOOL_KEYS,
  type Area,
  type Engine,
  type EngineState,
  type ImageInfo,
  type Other,
  type Progress,
} from "./engine";
export { EXPORT_MARGIN, type Background } from "./export";
export { boardData, checkedObject, FIRST_VERSION, FORMAT_VERSION, parseBoard, serializeBoard, type BoardContent, type BoardError, type PictureLookup } from "./format";
export { applyPatches, type Patch } from "./patch";
export {
  DEFAULT_PICTURE_SETTINGS,
  fromBase64,
  isPictureName,
  PICTURE_LIMITS,
  pictureFrom,
  pictureName,
  Pictures,
  toBase64,
  type EncodeReport,
  type Picture,
  type PictureSettings,
  type PictureSource,
} from "./picture";
export { DEFAULT_RECOGNITION, RECOGNITION_LIMITS, type RecognitionSettings } from "./recognize";
export { DEFAULT_PEN, PEN_LIMITS, type PenSettings } from "./smoothing";
export { COLORS, DEFAULT_STYLE, NOTE_COLORS, WIDTHS, type Style } from "./style";
export type { Recognition, ToolName } from "./tools/tool";
export type { BoardObject, ImageObject, View } from "./types";
