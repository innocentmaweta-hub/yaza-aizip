export interface IElectronAPI {
    minimize: () => void;
    maximize: () => void;
    close: () => void;
    onMaximizedChange: (callback: (isMaximized: boolean) => void) => void;
    analyzePaper: (payload: { studentInfo: any; markingScheme: string; studentPaper: string }) => Promise<any>;
}

declare global {
    interface Window {
        electron: IElectronAPI;
    }
}