import { createContext, useContext } from 'react';

/** Which journey the open mission belongs to. Renderers that store data need it. */
export const JourneyIdContext = createContext<string>('');
export const useJourneyId = () => useContext(JourneyIdContext);
