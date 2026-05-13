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
  ReservationLeadFactory,
} from './leads';
import { AboutHandler } from './scenarios/about.handler';
import { FeedbackHandler } from './scenarios/feedback.handler';
import { HookahSliderHandler } from './scenarios/hookah-slider.handler';
import { LoyaltyCardHandler } from './scenarios/loyalty-card.handler';
import { MainMenuHandler } from './scenarios/main-menu.handler';
import { MenuCatalogHandler } from './scenarios/menu-catalog.handler';
import { ReservationHandler } from './scenarios/reservation.handler';

const scenarioHandlersProvider = {
  provide: SCENARIO_HANDLERS,
  useFactory: (
    mainMenuHandler: MainMenuHandler,
    menuCatalogHandler: MenuCatalogHandler,
    aboutHandler: AboutHandler,
    hookahSliderHandler: HookahSliderHandler,
    loyaltyCardHandler: LoyaltyCardHandler,
    reservationHandler: ReservationHandler,
    feedbackHandler: FeedbackHandler,
  ): readonly ScenarioHandler[] => [
    mainMenuHandler,
    menuCatalogHandler,
    aboutHandler,
    hookahSliderHandler,
    loyaltyCardHandler,
    reservationHandler,
    feedbackHandler,
  ],
  inject: [
    MainMenuHandler,
    MenuCatalogHandler,
    AboutHandler,
    HookahSliderHandler,
    LoyaltyCardHandler,
    ReservationHandler,
    FeedbackHandler,
  ],
};

@Module({
  providers: [
    MainMenuHandler,
    MenuCatalogHandler,
    AboutHandler,
    HookahSliderHandler,
    LoyaltyCardHandler,
    ReservationHandler,
    FeedbackHandler,
    FeedbackLeadFactory,
    LeadsService,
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
