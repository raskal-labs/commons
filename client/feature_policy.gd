extends RefCounted

# Suspended at this review boundary; storage and historical implementation remain intact.
const OPTICAL_ENABLED := false
const OPTICAL_ACTIONS := ["lens", "toggle", "lower", "raise", "inventory", "navigation", "cameraApp", "photo", "scanner", "scan", "compendium", "offer", "receive", "bootDone", "receiptDone", "surveyAccept", "surveyDefer", "trackSurvey", "stopTracking", "tint"]
const OPTICAL_WIRE := ["transmissionPresented", "receiveOptical", "ackOpticalOffer", "ackOptical", "opticalLens", "surveyStatus", "surveyAccept", "surveyDefer", "surveyScan", "surveyAttach"]

static func action_allowed(action: String) -> bool:
	return OPTICAL_ENABLED or action not in OPTICAL_ACTIONS

static func wire_allowed(action: String) -> bool:
	return OPTICAL_ENABLED or action not in OPTICAL_WIRE
