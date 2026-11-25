/**
 * The words of the feature «Discogs values» (F93 TASK-02, NFR-03; F75), in English and in Portuguese: every text that names
 * Discogs, and the texts of a run of «Update values» and of the seller settings. They were in the dictionaries of the inventory and of the shell, which
 * every visitor downloads; they come down with the module of the feature now, which registers them when it arrives
 * (features/discogs/index.js). With the feature off none of these words is in the browser.
 *
 * The owner edits them in the Painel's «Textos» like any other text: the Painel, which is the administrator's alone, loads
 * this dictionary always (screens/admin/panelCode.ts); the site loads it only with the feature on, and then puts what was
 * published over it (services/content/contentWiring.js, `extendPublishedReserve`).
 */
import { discogsValues } from '../../i18n/pt/discogsValues.js'

export const en = {
    'inventory.action.values.about': 'Reads the estimated value of every album from Discogs. You can stop it, and the inventory stays usable.',
    'inventory.action.values.title': 'Read the estimated value of every album from Discogs',
    'inventory.card.edition': 'Open this edition on Discogs',
    'inventory.run.out.noEdition.one': '{count} album has no CD edition on Discogs.',
    'inventory.run.out.noEdition.other': '{count} albums have no CD edition on Discogs.',
    'inventory.run.out.noSuggestion.one': 'Discogs suggests no price for {count} album.',
    'inventory.run.out.noSuggestion.other': 'Discogs suggests no price for {count} albums.',
    'inventory.run.out.stopped.off': 'Discogs values were turned off on the server, so the reading stopped.',
    'inventory.run.out.stopped.tokenRefused': 'Discogs refused the token of the app, so the reading stopped. The token on the server has to be replaced.',
    'inventory.seller.strong': 'Discogs suggests prices only to accounts with seller settings filled in.',
    'inventory.sheet.item.edition': 'This edition on Discogs ↗',
    'inventory.toast.valuesOff': 'Discogs values are turned off on the server.',
    'inventory.totals.discogsEach': 'Each value links to its edition on Discogs.',
    'inventory.totals.lowestNote': 'Discogs values are lowest asking prices for now.',
    'inventory.value.discogsLead': 'What this CD sells for on Discogs, by the condition of the disc. The value of the album is the mean of the three.',
    'inventory.value.editionNamed': 'Edition: {title} (CD), the most common CD edition on Discogs.',
    'inventory.value.editionUnnamed': 'Edition: The most common CD edition on Discogs.',
    'inventory.value.failure.limit': 'Discogs limit reached',
    'inventory.value.failure.noAnswer': 'Discogs did not answer',
    'inventory.value.failure.tokenRefused': 'Discogs refused the token',
    'inventory.value.kind.lowest': 'Lowest asking price for this CD edition on Discogs',
    'inventory.value.kind.suggestion': 'Mean of Mint, Near Mint and Very Good Plus on Discogs, for the most common CD edition',
    'inventory.value.lowestLabel': 'Lowest price for sale on Discogs:',
    'inventory.value.lowestLead': 'The lowest price this CD was listed at on Discogs when it was read. It is an asking price, not what the disc usually sells for.',
    'inventory.value.needsSettings': 'Discogs gives a suggestion by the condition of the disc (Mint, Near Mint, Very Good Plus) only to accounts with seller settings filled in.',
    'inventory.value.noEdition': 'No CD edition found on Discogs',
    'inventory.value.noEditionLead': 'Discogs has no CD edition under this artist and title, so there is no value to read.',
    'inventory.value.noSuggestion': 'No price suggested on Discogs',
    'inventory.value.noSuggestionLead': 'Discogs has this CD edition and suggests no price for it, so there is no value to read.',
    'inventory.value.none.noSuggestion': 'No price suggested on Discogs',
    'inventory.value.none.noneForSale': 'None for sale on Discogs now',
    'inventory.value.noneForSale': 'None for sale on Discogs now',
    'inventory.value.noneForSaleLead': 'Nobody sells this CD edition on Discogs now, so there is no price to read.',
    'inventory.value.readingLead': 'Reading the value from Discogs…',
    'inventory.value.seeIt': 'See it on Discogs',
    'inventory.value.useDiscogs': 'Use the Discogs value instead',
    'inventory.value.yoursLeadOn': 'You wrote this value. Reading values from Discogs never changes it.',
    'shell.footer.discogsNotice': "This application uses Discogs' API but is not affiliated with, sponsored or endorsed by Discogs. 'Discogs' is a trademark of Zink Media, LLC.",
    'inventory.seller.rest': 'Until then, the values here are the lowest price each CD is for sale at. Fill the settings in at',
    'inventory.seller.after': ': the suggestions are tried again the next time values are read.',
    'inventory.run.progress': 'Reading values… {done} of {total}',
    'inventory.run.stop': 'Stop',
    'inventory.run.duration.one': 'about a minute',
    'inventory.run.duration.other': 'about {minutes} minutes',
    'inventory.run.readingRest.one': 'You can keep using the inventory. This takes {duration} for {count} album.',
    'inventory.run.readingRest.other': 'You can keep using the inventory. This takes {duration} for {count} albums.',
    'inventory.run.waiting.one': '{count} album is waiting for a value.',
    'inventory.run.waiting.other': '{count} albums are waiting for a value.',
    'inventory.run.waitingRest.one': 'Reading it takes {duration}.',
    'inventory.run.waitingRest.other': 'Reading them takes {duration}.',
    'inventory.run.readNow.one': 'Read it now',
    'inventory.run.readNow.other': 'Read them now',
    'inventory.run.out.read.one': 'Values read for {read} of {total} album.',
    'inventory.run.out.read.other': 'Values read for {read} of {total} albums.',
    'inventory.run.out.failed.one': '{count} album could not be read: {list}.',
    'inventory.run.out.failed.other': '{count} albums could not be read: {list}.',
    'inventory.run.out.unkept.one': '{count} value could not be saved to your inventory. This browser keeps it for six hours; Update values tries to save it again.',
    'inventory.run.out.unkept.other': '{count} values could not be saved to your inventory. This browser keeps them for six hours; Update values tries to save them again.',
    'inventory.run.out.stopped.signIn': 'Reading values needs you signed in with an account, so the reading stopped.',
    'inventory.run.out.stopped.limit': 'The limit of requests was reached and asks for a long wait, so the reading stopped. Try again later.',
    'inventory.run.out.aborted': 'Stopped by you after {done} of {total}.',
    'inventory.run.unkeptValue': 'The value was read but not saved to your inventory. This browser keeps it for six hours; Update values tries to save it again.',
}

/** The Portuguese lives in the house of the Portuguese texts (i18n/pt/discogsValues.js). */
export const pt = discogsValues
