/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as academyPaths from "../academyPaths.js";
import type * as admin from "../admin.js";
import type * as adminAuthActions from "../adminAuthActions.js";
import type * as aiActions from "../aiActions.js";
import type * as aiChat from "../aiChat.js";
import type * as aiManagement from "../aiManagement.js";
import type * as aiSubscriptions from "../aiSubscriptions.js";
import type * as auth from "../auth.js";
import type * as baleApi from "../baleApi.js";
import type * as baleBot from "../baleBot.js";
import type * as baleBotActions from "../baleBotActions.js";
import type * as baleMiniAppAuth from "../baleMiniAppAuth.js";
import type * as baleWebhook from "../baleWebhook.js";
import type * as betaApp from "../betaApp.js";
import type * as betaBot from "../betaBot.js";
import type * as betaBotWebhook from "../betaBotWebhook.js";
import type * as betaMiniAppAuth from "../betaMiniAppAuth.js";
import type * as bioNetwork from "../bioNetwork.js";
import type * as bioNetworkActions from "../bioNetworkActions.js";
import type * as bioNetworkAdapters from "../bioNetworkAdapters.js";
import type * as certificates from "../certificates.js";
import type * as classEnroll from "../classEnroll.js";
import type * as collab from "../collab.js";
import type * as comments from "../comments.js";
import type * as content from "../content.js";
import type * as contentStudio from "../contentStudio.js";
import type * as courseStudio from "../courseStudio.js";
import type * as crons from "../crons.js";
import type * as dailyQuizAdmin from "../dailyQuizAdmin.js";
import type * as emailOtp from "../emailOtp.js";
import type * as enroll from "../enroll.js";
import type * as examReports from "../examReports.js";
import type * as flyExperiments from "../flyExperiments.js";
import type * as flyObservations from "../flyObservations.js";
import type * as flyProjects from "../flyProjects.js";
import type * as game from "../game.js";
import type * as genotab_index from "../genotab/index.js";
import type * as genotab_lessons_biochemistry from "../genotab/lessons/biochemistry.js";
import type * as genotab_lessons_bioinformatics from "../genotab/lessons/bioinformatics.js";
import type * as genotab_lessons_biotechnology from "../genotab/lessons/biotechnology.js";
import type * as genotab_lessons_builder from "../genotab/lessons/builder.js";
import type * as genotab_lessons_ch1 from "../genotab/lessons/ch1.js";
import type * as genotab_lessons_ch2 from "../genotab/lessons/ch2.js";
import type * as genotab_lessons_ch3 from "../genotab/lessons/ch3.js";
import type * as genotab_lessons_ch4 from "../genotab/lessons/ch4.js";
import type * as genotab_lessons_genetics from "../genotab/lessons/genetics.js";
import type * as genotab_lessons_immunology from "../genotab/lessons/immunology.js";
import type * as genotab_lessons_microbiology from "../genotab/lessons/microbiology.js";
import type * as genotab_lessons_molecular from "../genotab/lessons/molecular.js";
import type * as genotab_lessons_virology from "../genotab/lessons/virology.js";
import type * as genotab_model from "../genotab/model.js";
import type * as genotabCore from "../genotabCore.js";
import type * as genotabLearning from "../genotabLearning.js";
import type * as genovaLab from "../genovaLab.js";
import type * as genovaLabData from "../genovaLabData.js";
import type * as googleAuth from "../googleAuth.js";
import type * as http from "../http.js";
import type * as inbox from "../inbox.js";
import type * as instructorTools from "../instructorTools.js";
import type * as lab from "../lab.js";
import type * as marketplace from "../marketplace.js";
import type * as mentor from "../mentor.js";
import type * as miniAppAuth from "../miniAppAuth.js";
import type * as notifications from "../notifications.js";
import type * as offlinePayments from "../offlinePayments.js";
import type * as popups from "../popups.js";
import type * as profiles from "../profiles.js";
import type * as promotions from "../promotions.js";
import type * as research from "../research.js";
import type * as researchAdapters from "../researchAdapters.js";
import type * as researchIngest from "../researchIngest.js";
import type * as resumes from "../resumes.js";
import type * as seed from "../seed.js";
import type * as seedBioDiagnostic from "../seedBioDiagnostic.js";
import type * as sendOtpEmail from "../sendOtpEmail.js";
import type * as siteDemos from "../siteDemos.js";
import type * as siteSettings from "../siteSettings.js";
import type * as siteStudio from "../siteStudio.js";
import type * as skills from "../skills.js";
import type * as studyPlanner from "../studyPlanner.js";
import type * as superAdmin from "../superAdmin.js";
import type * as support from "../support.js";
import type * as syncData from "../syncData.js";
import type * as telegramBot from "../telegramBot.js";
import type * as telegramBotActions from "../telegramBotActions.js";
import type * as telegramBotExtras from "../telegramBotExtras.js";
import type * as telegramHtml from "../telegramHtml.js";
import type * as telegramMiniAppAuth from "../telegramMiniAppAuth.js";
import type * as telegramNotifications from "../telegramNotifications.js";
import type * as telegramSetupWebhook from "../telegramSetupWebhook.js";
import type * as telegramWebhook from "../telegramWebhook.js";
import type * as tests from "../tests.js";
import type * as ticketCleanup from "../ticketCleanup.js";
import type * as tickets from "../tickets.js";
import type * as upload from "../upload.js";
import type * as userAuthActions from "../userAuthActions.js";
import type * as users from "../users.js";
import type * as virtualFlies from "../virtualFlies.js";
import type * as webhooks from "../webhooks.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  academyPaths: typeof academyPaths;
  admin: typeof admin;
  adminAuthActions: typeof adminAuthActions;
  aiActions: typeof aiActions;
  aiChat: typeof aiChat;
  aiManagement: typeof aiManagement;
  aiSubscriptions: typeof aiSubscriptions;
  auth: typeof auth;
  baleApi: typeof baleApi;
  baleBot: typeof baleBot;
  baleBotActions: typeof baleBotActions;
  baleMiniAppAuth: typeof baleMiniAppAuth;
  baleWebhook: typeof baleWebhook;
  betaApp: typeof betaApp;
  betaBot: typeof betaBot;
  betaBotWebhook: typeof betaBotWebhook;
  betaMiniAppAuth: typeof betaMiniAppAuth;
  bioNetwork: typeof bioNetwork;
  bioNetworkActions: typeof bioNetworkActions;
  bioNetworkAdapters: typeof bioNetworkAdapters;
  certificates: typeof certificates;
  classEnroll: typeof classEnroll;
  collab: typeof collab;
  comments: typeof comments;
  content: typeof content;
  contentStudio: typeof contentStudio;
  courseStudio: typeof courseStudio;
  crons: typeof crons;
  dailyQuizAdmin: typeof dailyQuizAdmin;
  emailOtp: typeof emailOtp;
  enroll: typeof enroll;
  examReports: typeof examReports;
  flyExperiments: typeof flyExperiments;
  flyObservations: typeof flyObservations;
  flyProjects: typeof flyProjects;
  game: typeof game;
  "genotab/index": typeof genotab_index;
  "genotab/lessons/biochemistry": typeof genotab_lessons_biochemistry;
  "genotab/lessons/bioinformatics": typeof genotab_lessons_bioinformatics;
  "genotab/lessons/biotechnology": typeof genotab_lessons_biotechnology;
  "genotab/lessons/builder": typeof genotab_lessons_builder;
  "genotab/lessons/ch1": typeof genotab_lessons_ch1;
  "genotab/lessons/ch2": typeof genotab_lessons_ch2;
  "genotab/lessons/ch3": typeof genotab_lessons_ch3;
  "genotab/lessons/ch4": typeof genotab_lessons_ch4;
  "genotab/lessons/genetics": typeof genotab_lessons_genetics;
  "genotab/lessons/immunology": typeof genotab_lessons_immunology;
  "genotab/lessons/microbiology": typeof genotab_lessons_microbiology;
  "genotab/lessons/molecular": typeof genotab_lessons_molecular;
  "genotab/lessons/virology": typeof genotab_lessons_virology;
  "genotab/model": typeof genotab_model;
  genotabCore: typeof genotabCore;
  genotabLearning: typeof genotabLearning;
  genovaLab: typeof genovaLab;
  genovaLabData: typeof genovaLabData;
  googleAuth: typeof googleAuth;
  http: typeof http;
  inbox: typeof inbox;
  instructorTools: typeof instructorTools;
  lab: typeof lab;
  marketplace: typeof marketplace;
  mentor: typeof mentor;
  miniAppAuth: typeof miniAppAuth;
  notifications: typeof notifications;
  offlinePayments: typeof offlinePayments;
  popups: typeof popups;
  profiles: typeof profiles;
  promotions: typeof promotions;
  research: typeof research;
  researchAdapters: typeof researchAdapters;
  researchIngest: typeof researchIngest;
  resumes: typeof resumes;
  seed: typeof seed;
  seedBioDiagnostic: typeof seedBioDiagnostic;
  sendOtpEmail: typeof sendOtpEmail;
  siteDemos: typeof siteDemos;
  siteSettings: typeof siteSettings;
  siteStudio: typeof siteStudio;
  skills: typeof skills;
  studyPlanner: typeof studyPlanner;
  superAdmin: typeof superAdmin;
  support: typeof support;
  syncData: typeof syncData;
  telegramBot: typeof telegramBot;
  telegramBotActions: typeof telegramBotActions;
  telegramBotExtras: typeof telegramBotExtras;
  telegramHtml: typeof telegramHtml;
  telegramMiniAppAuth: typeof telegramMiniAppAuth;
  telegramNotifications: typeof telegramNotifications;
  telegramSetupWebhook: typeof telegramSetupWebhook;
  telegramWebhook: typeof telegramWebhook;
  tests: typeof tests;
  ticketCleanup: typeof ticketCleanup;
  tickets: typeof tickets;
  upload: typeof upload;
  userAuthActions: typeof userAuthActions;
  users: typeof users;
  virtualFlies: typeof virtualFlies;
  webhooks: typeof webhooks;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
