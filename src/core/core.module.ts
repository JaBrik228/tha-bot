import { Module } from '@nestjs/common';
import {
  SCENARIO_HANDLERS,
  ScenarioHandler,
} from '@/core/domain/ports/scenario-handler';

import {
  ConversationService,
  FlowEngineService,
  IdempotencyService,
  ScenarioRegistry,
} from './flow';
import {
  FeedbackLeadFactory,
  LeadsService,
  PromoLeadFactory,
  ReservationLeadFactory,
} from './leads';
import { AboutHandler } from './scenarios/about.handler';
import { FeedbackHandler } from './scenarios/feedback.handler';
import { MainMenuHandler } from './scenarios/main-menu.handler';
import { MenuCatalogHandler } from './scenarios/menu-catalog.handler';
import { PromoHandler } from './scenarios/promo.handler';
import { ReservationHandler } from './scenarios/reservation.handler';

const scenarioHandlersProvider = {
  provide: SCENARIO_HANDLERS,
  useFactory: (
    mainMenuHandler: MainMenuHandler,
    menuCatalogHandler: MenuCatalogHandler,
    aboutHandler: AboutHandler,
    reservationHandler: ReservationHandler,
    feedbackHandler: FeedbackHandler,
    promoHandler: PromoHandler,
  ): readonly ScenarioHandler[] => [
    mainMenuHandler,
    menuCatalogHandler,
    aboutHandler,
    reservationHandler,
    feedbackHandler,
    promoHandler,
  ],
  inject: [
    MainMenuHandler,
    MenuCatalogHandler,
    AboutHandler,
    ReservationHandler,
    FeedbackHandler,
    PromoHandler,
  ],
};

@Module({
  providers: [
    MainMenuHandler,
    MenuCatalogHandler,
    AboutHandler,
    ReservationHandler,
    FeedbackHandler,
    PromoHandler,
    FeedbackLeadFactory,
    LeadsService,
    PromoLeadFactory,
    ReservationLeadFactory,
    scenarioHandlersProvider,
    ScenarioRegistry,
    ConversationService,
    IdempotencyService,
    FlowEngineService,
  ],
  exports: [
    ScenarioRegistry,
    ConversationService,
    IdempotencyService,
    FlowEngineService,
    LeadsService,
  ],
})
export class CoreModule {}
