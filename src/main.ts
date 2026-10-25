import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app.component';
import { BarController, BarElement, CategoryScale, Chart, LinearScale } from 'chart.js';

// Chart registres
Chart.register(CategoryScale, LinearScale, BarController, BarElement);

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
