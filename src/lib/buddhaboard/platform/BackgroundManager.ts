/**
 * BackgroundManager — Gère le fond d'écran dynamique (Time-lapse).
 * Basé sur deux vidéos de 4s couvrant chacune 12h de la journée.
 * 00h-12h: 00to12.mp4
 * 12h-00h: 12to00.mp4
 */

export class BackgroundManager {
    private video1: HTMLVideoElement | null = null;
    private video2: HTMLVideoElement | null = null;
    private transitionImg: HTMLImageElement | null = null;
    private container: HTMLElement | null = null;
    private currentPhase: 'morning' | 'evening' | null = null;

    constructor() {
        this.container = document.getElementById('background');
        if (!this.container) return;
        this.init();
    }

    private async init() {
        // Nettoyage de l'image par défaut si présente
        const defaultImg = this.container?.querySelector('.background__image');
        if (defaultImg) defaultImg.remove();

        // Image de transition (Midi)
        this.transitionImg = new Image();
        this.transitionImg.src = '/background1Buddhachannel.png';
        this.transitionImg.style.cssText = 'position:absolute; top:0; left:0; width:100%; height:100%; object-fit:cover; opacity:0; transition:opacity 1s; z-index:1;';
        this.container?.appendChild(this.transitionImg);

        try {
            // Création asynchrone via Blob pour contourner le bug des Range Requests sur Desktop Chrome + Cloudflare
            const [url1, url2] = await Promise.all([
                this.fetchVideoBlobUrl('/00to12.mp4'),
                this.fetchVideoBlobUrl('/12to00.mp4')
            ]);

            this.video1 = this.createVideoElement(url1);
            this.video2 = this.createVideoElement(url2);
            
            this.container?.appendChild(this.video1);
            this.container?.appendChild(this.video2);

            // Lancement de la boucle de mise à jour une fois les vidéos chargées en RAM
            this.updateFrame();
            setInterval(() => this.updateFrame(), 10000); // Mise à jour toutes les 10s pour la précision
        } catch (e) {
            console.error("[BackgroundManager] Erreur chargement des vidéos Blob", e);
        }
    }

    private async fetchVideoBlobUrl(url: string): Promise<string> {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const blob = await response.blob();
        return URL.createObjectURL(blob);
    }

    private createVideoElement(src: string): HTMLVideoElement {
        const video = document.createElement('video');
        video.src = src;
        video.muted = true;
        video.playsInline = true;
        video.preload = 'auto';
        video.style.cssText = 'position:absolute; top:0; left:0; width:100%; height:100%; object-fit:cover; opacity:0; transition:opacity 1.5s; z-index:0;';
        return video;
    }

    private updateFrame() {
        const now = new Date();
        const hours = now.getHours();
        const minutes = now.getMinutes();
        const seconds = now.getSeconds();
        const totalSecondsInDay = hours * 3600 + minutes * 60 + seconds;

        let phase: 'morning' | 'evening' = hours < 12 ? 'morning' : 'evening';
        let progressInPhase: number; // 0 to 1

        if (phase === 'morning') {
            // De 00:00:00 à 11:59:59
            progressInPhase = totalSecondsInDay / (12 * 3600);
        } else {
            // De 12:00:00 à 23:59:59
            progressInPhase = (totalSecondsInDay - 12 * 3600) / (12 * 3600);
        }

        const targetTime = progressInPhase * 4; // Mapping sur les 4 secondes de vidéo

        this.handleSwitch(phase, targetTime);
    }

    private handleSwitch(phase: 'morning' | 'evening', targetTime: number) {
        if (!this.video1 || !this.video2 || !this.transitionImg) return;

        const activeVideo = phase === 'morning' ? this.video1 : this.video2;
        const inactiveVideo = phase === 'morning' ? this.video2 : this.video1;

        // Force le chargement sur certains mobiles (ex: iOS Safari) qui ignorent preload="auto"
        if (activeVideo.readyState === 0) {
            activeVideo.load();
        }

        // Calage de la frame (attendre les métadonnées si nécessaire)
        const setFrame = () => {
            try {
                activeVideo.currentTime = targetTime;
            } catch (e) {
                console.warn("[BackgroundManager] Impossible de caler la vidéo :", e);
            }
        };

        if (activeVideo.readyState >= 1) { // 1 = HAVE_METADATA
            setFrame();
        } else {
            activeVideo.addEventListener('loadedmetadata', setFrame, { once: true });
        }

        // Gestion de l'opacité (Crossfade)
        if (this.currentPhase !== phase) {
            activeVideo.style.opacity = '1';
            inactiveVideo.style.opacity = '0';
            this.currentPhase = phase;
        }

        // Cas particulier de Midi pile (Transition image)
        const now = new Date();
        if (now.getHours() === 12 && now.getMinutes() < 5) {
            this.transitionImg.style.opacity = '1';
        } else {
            this.transitionImg.style.opacity = '0';
        }
    }
}
