// Runtime suspension only: never alter equipment, discovery or capture records.
export const opticalActions = Object.freeze(['transmissionPresented', 'receiveOptical', 'ackOpticalOffer', 'ackOptical', 'opticalLens', 'surveyStatus', 'surveyAccept', 'surveyDefer', 'surveyScan', 'surveyAttach']);
export const opticalEnabled = process.env.COMMONS_OPTICAL_ENABLED === '1';
