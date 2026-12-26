import React from 'react';
import popoutFlat from "./images/tabler/external-link-1e88e5.svg"
import pdfIcon from "./images/tabler/file-type-pdf-d32f2f.svg"
import documentIcon from "./images/tabler/file-text-424242.svg"
import coverIcon from "./images/lp-cover.jpg"
import audibookIcon from "./images/tabler/headphones-1565c0.svg"
import lpfoundIcon from "./images/lp-found-fox.png"
import tintenfassIcon from "./images/inkwell.svg"
import pinnedIcon from "./images/tabler/pin-filled.svg"
import unpinnedIcon from "./images/tabler/pin.svg"

import {
    Button,
    Checkbox,
    CircularProgress,
    FormControl,
    FormControlLabel,
    Grid,
    IconButton,
    InputLabel,
    ListItemText,
    MenuItem,
    Select,
    TextField,
    Tooltip,
    withStyles,
} from "@material-ui/core";
import ViewList from "@material-ui/icons/ViewList";
import ViewModule from "@material-ui/icons/ViewModule";
import KeyboardArrowUp from "@material-ui/icons/KeyboardArrowUp";
import GetApp from "@material-ui/icons/GetApp";
import OpenInNew from "@material-ui/icons/OpenInNew";
import CheckCircle from "@material-ui/icons/CheckCircle";
import RadioButtonUnchecked from "@material-ui/icons/RadioButtonUnchecked";
import {groupByEnabled, sortNavEnabled} from "./featureFlags";
import {displayForIso15924Scripts, LangIsoMaps, LangPair, nameFor15924, nameFor6391, nameFor6393} from "./langIsoLookup";
import {ensurePolyglitDataPreloaded, getCachedLangIsoMaps, getCachedTrove} from "./polyglitJsonCache";
import {bustImageUrl} from "./troveUrls";

const GROUP_BY_ENABLED = groupByEnabled();
const SORT_NAV_ENABLED = sortNavEnabled();

enum CaptionMode {
    TITLES = "titles",
    LANGUAGES = "languages"
}

enum ViewMode {
    GALLERY = "gallery",
    LIST = "list"
}

/**
 * Gallery sort: each dimension has ascending (↑) and descending (↓).
 * Ascending date-added is oldest first; descending is newest first.
 */
type GallerySortBy =
    | "languageAsc"
    | "languageDesc"
    | "titleAsc"
    | "titleDesc"
    | "yearAsc"
    | "yearDesc"
    | "dateAddedAsc"
    | "dateAddedDesc";

/** Gallery/list section grouping. */
type GroupByOption = "none" | "language" | "year" | "script" | "owned";

interface GroupNavMarker {
    label: string;
    documentTop: number;
}


interface LightboxLink {
    label: string,
    url: string,
    opensInLightbox?: boolean,
}
/** List table columns that support client-side sort. */
type ListSortColumn =
    | "thumbnail"
    | "title"
    | "year"
    | "dateAdded"
    | "languageString"
    | "language"
    | "lang6393"
    | "lang6391"
    | "langTag"
    | "lpid"
    | "author"
    | "translator"
    | "illustrator"
    | "narrator"
    | "translationTitle"
    | "translationTitleTransliterated"
    | "publisher"
    | "publisherSeries"
    | "publicationLocation"
    | "publicationCountry"
    | "publicationInfo"
    | "format"
    | "isbn13"
    | "isbn10"
    | "asin"
    | "script"
    | "scriptFamily"
    | "spokenIn"
    | "owned"
    | "quantity"
    | "acquiredFrom"
    | "tintenfassId"
    | "searchWords";

type ListColumnDef = {
    key: ListSortColumn;
    label: string;
    /**
     * Plain-text accessor used both for the cell content and sorting. Omitted for
     * columns rendered specially (thumbnail and the generated language/lang columns).
     */
    value?: (lp: TroveItemDetails) => string;
};

/** Canonical list-view column order and labels; also the source of truth for the column picker. */
const LIST_COLUMNS: ListColumnDef[] = [
    {key: "thumbnail", label: "Thumbnail"},
    {key: "title", label: "Title", value: (lp) => lp.title ?? ""},
    {key: "year", label: "Year", value: (lp) => lp.year ?? ""},
    {key: "dateAdded", label: "Date added", value: (lp) => lp["date-added"] ?? ""},
    {key: "languageString", label: "Language Description"},
    {key: "language", label: "Language", value: (lp) => lp.language ?? ""},
    {key: "lang6393", label: "lang"},
    {key: "lang6391", label: "lang2"},
    {key: "langTag", label: "langTag"},
    {key: "lpid", label: "lpid", value: (lp) => lp.lpid ?? ""},
    {key: "author", label: "Author", value: (lp) => lp.author ?? ""},
    {key: "translator", label: "Translated by", value: (lp) => lp.translator ?? ""},
    {key: "illustrator", label: "Illustrated by", value: (lp) => lp.illustrator ?? ""},
    {key: "narrator", label: "Narrated by", value: (lp) => lp.narrator ?? ""},
    {key: "translationTitle", label: "Title in translation", value: (lp) => lp["translation-title"] ?? ""},
    {key: "translationTitleTransliterated", label: "Title transliterated", value: (lp) => lp["translation-title-transliterated"] ?? ""},
    {key: "publisher", label: "Publisher", value: (lp) => lp.publisher ?? ""},
    {key: "publisherSeries", label: "Publisher series", value: (lp) => lp["publisher-series"] ?? ""},
    {key: "publicationLocation", label: "Publication location", value: (lp) => lp["publication-location"] ?? ""},
    {key: "publicationCountry", label: "Publication country", value: (lp) => lp["publication-country"] ?? ""},
    {key: "publicationInfo", label: "Publication info", value: (lp) => [lp.publisher, lp["publication-location"], lp["publication-country"], lp["publication-date"]].filter(Boolean).join(", ")},
    {key: "format", label: "Format", value: (lp) => lp.format ?? ""},
    {key: "isbn13", label: "ISBN-13", value: (lp) => lp.isbn13 ?? ""},
    {key: "isbn10", label: "ISBN-10", value: (lp) => lp.isbn10 ?? ""},
    {key: "asin", label: "ASIN", value: (lp) => lp.asin ?? ""},
    {key: "script", label: "Script", value: (lp) => lp.script ?? ""},
    {key: "scriptFamily", label: "Script family", value: (lp) => lp["script-family"] ?? ""},
    {key: "spokenIn", label: "Spoken in", value: (lp) => lp["language-spoken-in"] ?? ""},
    {key: "owned", label: "Owned", value: (lp) => lp.owned ?? ""},
    {key: "quantity", label: "Quantity", value: (lp) => (lp.quantity != null ? String(lp.quantity) : "")},
    {key: "acquiredFrom", label: "Acquired from", value: (lp) => lp["acquired-from"] ?? ""},
    {key: "tintenfassId", label: "Tintenfass ID", value: (lp) => lp.tintenfassId ?? ""},
    {key: "searchWords", label: "Search words", value: (lp) => lp["search-words"] ?? ""},
];
const LIST_COLUMN_KEYS: ListSortColumn[] = LIST_COLUMNS.map((c) => c.key);
/** Columns shown by default; the rest are opt-in via the column picker. */
const DEFAULT_LIST_COLUMN_KEYS: ListSortColumn[] = [
    "thumbnail", "title", "languageString", "year", "isbn13",
];
const LIST_COLUMN_BY_KEY: Record<ListSortColumn, ListColumnDef> = LIST_COLUMNS.reduce(
    (acc, c) => {
        acc[c.key] = c;
        return acc;
    },
    {} as Record<ListSortColumn, ListColumnDef>,
);

export interface TroveItemDetails {
    "acquired-from"?: string,
    "comments"?: string[],
    "date-added"?: string,
    "language-spoken-in"?: string,
    "publication-country"?: string,
    "publication-date"?: string,
    "publication-location"?: string,
    "script"?: string,
    /** ISO 15924 script subtags (e.g. Cyrl, Latn). */
    scripts?: string[],
    "script-family"?: string,
    "search-words"?: string
    "tags"?: string[],
    "translation-title"?: string,
    "translation-title-transliterated"?: string,
    author?: string,
    asin?: string,
    files?: string[],
    format?: string,
    illustrator?: string,
    isbn13?: string,
    isbn10?: string,
    langPairs?: LangPair[],
    language: string,
    largeImageUrl: string,
    lpid?: string,
    lumpOfText?: string,
    narrator?: string,
    owned?: string,
    publisher?: string,
    "publisher-series"?: string,
    quantity?: number,
    smallImageUrl: string,
    tintenfassId?: string
    title: string,
    translator?: string,
    year?: string,
}

export interface TroveItem {
    littlePrinceItem: TroveItemDetails,
    /** Stable table row identity (duplicate lpids / image URLs exist in data). */
    polyglitStableRowKey?: string,
}

function compareTroveItem(a: TroveItem, b: TroveItem) {
    if (a.littlePrinceItem.language >= b.littlePrinceItem.language) {
        return 1
    }
    return -1
}

export interface Trove {
    id: string,
    name: string,
    shortName: string,
    items: TroveItem[]
}


export enum FocusState {
    ALL,
    WANTED,
    OWNED,
    DUPLICATES
}

interface ShowcaseState {
    troveItems: TroveItem[],
    searchText: string,
    displayedTroveItems: TroveItem[],
    focusState?: FocusState
    focusItems: TroveItem[],
    FocusItemCount: number,
    langIsoMaps: LangIsoMaps | null,
    captionMode: CaptionMode,
    viewMode: ViewMode,
    gallerySortBy: GallerySortBy,
    listSortColumn: ListSortColumn | null,
    listSortAsc: boolean,
    /** When true, list/gallery only editions with more than one distinct lang or lang2 code in langPairs. */
    onlyMultilingualEditions: boolean,
    /** Split results into sections by language, year, script, or owned (none = flat). */
    groupBy: GroupByOption,
    /** User toggle: show/hide right-hand navigator in gallery. */
    showGroupNavigator: boolean,
    groupNavMarkers: GroupNavMarker[],
    activeGroupNavLabel: string | null,
    groupNavProgress: number,
    /** Brief scroll / image-decode feedback so the viewport does not read as “empty”. */
    resultsScrollCatchUp: boolean,
    /** Bottom floating affordance once the results section has been scrolled down. */
    showResultsScrollTopButton: boolean,
    /** Reveals the floating scroll-to-top affordance only when pointer is close. */
    resultsScrollTopButtonPointerNear: boolean,
    /** Keeps the footer visible until explicitly unpinned. */
    footerPinned: boolean,
    /** Global tooltip visibility toggle controlled from fixed footer. */
    tooltipsEnabled: boolean,
    /** Bumps to remount tooltip components and dismiss visible tooltips. */
    tooltipDismissNonce: number,
    /** After ESC, keep this image tooltip suppressed until pointer leaves that image. */
    tooltipHoverLockedImageKey: string | null,
    /** Hover-show delay for image tooltips in ms. Default 600; range 0–1800. */
    tooltipDelayMs: number,
    /** Active large image shown in the lightbox, if any. */
    lightboxImage: { url: string; title: string; links: LightboxLink[]; troveItem: TroveItem | null } | null,
    /** Stable keys of titles the user has selected. Persisted to localStorage. */
    selectedKeys: string[],
    /** When true, results are restricted to selected titles (composed with all other filters). */
    onlyShowSelected: boolean,
    /** Which list-view columns are visible (canonical order from LIST_COLUMNS). Persisted to localStorage. */
    visibleListColumns: ListSortColumn[],
}

export interface ShowcaseProps {
    // pageHeader: string,
    // pageSubtitle: string,
    troveUrl: string,
    collectionTitle: string,
    focusState?: FocusState
}

const BigWhiteTooltip = withStyles({
    arrow: {
        "&:before": {
            border: "1px solid #444444"
        },
        color: "white"
    },
    tooltip: {
        fontSize: "1em",
        backgroundColor: "white",
        border: "1px solid #444444",
        color: "#444444",
        borderRadius: ".2em",
        boxShadow: "0 0 0.5em 0.5em #f2f2f2",
        maxWidth: "none", // TODO this is not a good solution to the problem of the icons showing up after the rest of the text
    }
})(Tooltip);

const SmallTooltip = withStyles({
    tooltip: {
        fontSize: "1em",
        backgroundColor: "lightyellow",
        color: "darkslategray",
        border: "1px solid black",
    }
})(Tooltip);

const SCROLL_CATCH_UP_SHOW_DELAY_MS = 1500;
const SCROLL_CATCH_UP_SETTLE_DEBOUNCE_MS = 320;
const SELECTED_KEYS_STORAGE_KEY = "polyglit:selectedKeys";
const LIST_COLUMNS_STORAGE_KEY = "polyglit:listColumns:v2";


class Showcase extends React.Component<ShowcaseProps, ShowcaseState> {
    private groupSectionRefs = new Map<string, HTMLElement>();
    private groupNavButtonRefs = new Map<string, HTMLButtonElement>();
    private groupNavBodyRef = React.createRef<HTMLDivElement>();
    private renderedGroupLabels: string[] = [];
    private groupMeasureRafId: number | null = null;
    private groupMeasureTimeoutId: number | null = null;
    private scrollRafId: number | null = null;
    private searchResultsRef = React.createRef<HTMLDivElement>();
    private resultsScrollTopDockRef = React.createRef<HTMLDivElement>();
    private scrollCatchGen = 0;
    private scrollCatchDebounceId: number | null = null;
    private scrollCatchShowDelayId: number | null = null;
    private resultsScrollCatchSpinnerActive = false;
    private lastPointerClientPos: {x: number; y: number} | null = null;
    private currentHoveredImageTooltipKey: string | null = null;

    constructor(props: ShowcaseProps) {
        super(props)
        this.state = {
            troveItems: [],
            displayedTroveItems: [],
            focusItems: [],
            searchText: "",
            focusState: FocusState.OWNED,
            FocusItemCount: 0,
            langIsoMaps: null,
            captionMode: CaptionMode.TITLES,
            viewMode: ViewMode.GALLERY,
            gallerySortBy: "titleAsc",
            listSortColumn: null,
            listSortAsc: true,
            onlyMultilingualEditions: false,
            groupBy: "none",
            showGroupNavigator: true,
            groupNavMarkers: [],
            activeGroupNavLabel: null,
            groupNavProgress: 0,
            resultsScrollCatchUp: false,
            showResultsScrollTopButton: false,
            resultsScrollTopButtonPointerNear: false,
            footerPinned: false,
            tooltipsEnabled: false,
            tooltipDismissNonce: 0,
            tooltipHoverLockedImageKey: null,
            tooltipDelayMs: 500,
            lightboxImage: null,
            selectedKeys: [],
            onlyShowSelected: false,
            visibleListColumns: [...DEFAULT_LIST_COLUMN_KEYS],
        }
    }

    componentDidMount() {
        window.addEventListener("scroll", this.onWindowScroll, {passive: true});
        window.addEventListener("resize", this.onWindowResize);
        window.addEventListener("mousemove", this.onWindowMouseMove, {passive: true});
        window.addEventListener("keydown", this.onWindowKeyDown);
        this.updateResultsScrollTopButtonVisibility();
        this.loadPersistedSelectedKeys();
        this.loadPersistedListColumns();
        this.loadTrove(this.props.troveUrl);
    }

    private loadPersistedSelectedKeys() {
        try {
            const raw = localStorage.getItem(SELECTED_KEYS_STORAGE_KEY);
            if (raw == null) {
                return;
            }
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                const keys = parsed.filter((k): k is string => typeof k === "string");
                this.setState({selectedKeys: keys});
            }
        } catch {
            // Ignore unavailable/corrupt storage (e.g. private mode).
        }
    }

    private loadPersistedListColumns() {
        try {
            const raw = localStorage.getItem(LIST_COLUMNS_STORAGE_KEY);
            if (raw == null) {
                return;
            }
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                // Keep canonical order and drop any unknown/removed keys.
                const cols = LIST_COLUMN_KEYS.filter((k) => parsed.includes(k));
                if (cols.length > 0) {
                    this.setState({visibleListColumns: cols});
                }
            }
        } catch {
            // Ignore unavailable/corrupt storage (e.g. private mode).
        }
    }

    /** Updates visible columns (canonical order), refusing to leave zero columns, and persists. */
    private setVisibleListColumns(cols: ListSortColumn[]) {
        const ordered = LIST_COLUMN_KEYS.filter((k) => cols.includes(k));
        if (ordered.length === 0) {
            return;
        }
        this.setState({visibleListColumns: ordered});
        try {
            localStorage.setItem(LIST_COLUMNS_STORAGE_KEY, JSON.stringify(ordered));
        } catch {
            // Ignore unavailable storage.
        }
    }

    /** Stable identity for selection, consistent across views and filters. */
    private selectionKey(troveItem: TroveItem): string {
        const lp = troveItem.littlePrinceItem;
        return (
            troveItem.polyglitStableRowKey ??
            (lp.lpid != null && String(lp.lpid) !== "" ? String(lp.lpid) : null) ??
            (lp.smallImageUrl != null && String(lp.smallImageUrl) !== "" ? String(lp.smallImageUrl) : null) ??
            String(lp.title ?? "item")
        );
    }

    private isSelected(troveItem: TroveItem): boolean {
        return this.state.selectedKeys.indexOf(this.selectionKey(troveItem)) !== -1;
    }

    private toggleSelection(key: string) {
        this.setState(prev => {
            const next = new Set(prev.selectedKeys);
            if (next.has(key)) {
                next.delete(key);
            } else {
                next.add(key);
            }
            const arr = Array.from(next);
            try {
                localStorage.setItem(SELECTED_KEYS_STORAGE_KEY, JSON.stringify(arr));
            } catch {
                // Ignore unavailable storage.
            }
            const onlyShowSelected = prev.onlyShowSelected && arr.length > 0;
            return {selectedKeys: arr, onlyShowSelected};
        }, () => {
            this.refreshDisplayedTroveItems();
        });
    }

    private clearSelection() {
        try {
            localStorage.setItem(SELECTED_KEYS_STORAGE_KEY, JSON.stringify([]));
        } catch {
            // Ignore unavailable storage.
        }
        this.setState({selectedKeys: [], onlyShowSelected: false}, () => {
            this.refreshDisplayedTroveItems();
        });
    }

    private refreshDisplayedTroveItems() {
        this.search(this.state.searchText, this.state.focusState);
    }

    private onOnlyShowSelectedChanged(checked: boolean) {
        this.setState({onlyShowSelected: checked}, () => {
            this.refreshDisplayedTroveItems();
        });
    }

    private loadTrove(troveUrl: string) {
        ensurePolyglitDataPreloaded().then(() => {
            const trove = getCachedTrove(troveUrl);
            const langIsoMaps = getCachedLangIsoMaps(troveUrl) ?? null;
            if (!trove?.items) {
                console.error(`No cached trove for ${troveUrl}`);
                return;
            }
            console.log(`Got ${trove.items.length} Trove items (from cache)`);

            const troveItems = trove.items
                .map((item, idx) => {
                    if (item.polyglitStableRowKey == null) {
                        item.polyglitStableRowKey = `${trove.shortName || trove.id}#${idx}`;
                    }
                    item.littlePrinceItem.lumpOfText = this.searchableText(item, langIsoMaps);
                    return item;
                })
                .sort(compareTroveItem);
            const pred = this.troveItemMatchesPredicate("", this.props.focusState);
            const displayedTroveItems = troveItems.filter(pred);
            this.setState({
                troveItems,
                displayedTroveItems,
                langIsoMaps,
                searchText: "",
                focusState: FocusState.OWNED,
            });
            this.setFocus(this.props.focusState, troveItems);
        });
    }

    componentDidUpdate(prevProps: ShowcaseProps, prevState: ShowcaseState) {
        if (prevProps.troveUrl !== this.props.troveUrl) {
            this.loadTrove(this.props.troveUrl);
            return;
        }
        if (
            prevState.displayedTroveItems !== this.state.displayedTroveItems ||
            prevState.viewMode !== this.state.viewMode
        ) {
            this.updateResultsScrollTopButtonVisibility();
        }

        const navRelevantChange =
            prevState.displayedTroveItems !== this.state.displayedTroveItems ||
            prevState.groupBy !== this.state.groupBy ||
            prevState.viewMode !== this.state.viewMode ||
            prevState.gallerySortBy !== this.state.gallerySortBy ||
            prevState.showGroupNavigator !== this.state.showGroupNavigator;

        if (navRelevantChange) {
            if (this.isGroupNavigatorEnabled()) {
                this.scheduleGroupNavigatorMeasure();
            } else if (
                this.state.groupNavMarkers.length > 0 ||
                this.state.activeGroupNavLabel != null ||
                this.state.groupNavProgress !== 0
            ) {
                this.groupNavButtonRefs.clear();
                this.setState({
                    groupNavMarkers: [],
                    activeGroupNavLabel: null,
                    groupNavProgress: 0,
                });
            }
        }

        if (
            this.isGroupNavigatorEnabled() &&
            this.state.activeGroupNavLabel != null &&
            prevState.activeGroupNavLabel !== this.state.activeGroupNavLabel
        ) {
            const label = this.state.activeGroupNavLabel;
            window.requestAnimationFrame(() => this.maybeScrollActiveNavItemIntoView(label));
        }
    }

    /** Keep the active label visible inside the scrollable nav column without fighting the user. */
    private maybeScrollActiveNavItemIntoView(label: string) {
        const btn = this.groupNavButtonRefs.get(label);
        if (btn == null) {
            return;
        }
        const body = this.groupNavBodyRef.current;
        if (body == null) {
            btn.scrollIntoView({block: "nearest", inline: "nearest"});
            return;
        }
        const br = body.getBoundingClientRect();
        const r = btn.getBoundingClientRect();
        if (r.top < br.top || r.bottom > br.bottom) {
            btn.scrollIntoView({block: "nearest", inline: "nearest"});
        }
    }

    componentWillUnmount() {
        window.removeEventListener("scroll", this.onWindowScroll);
        window.removeEventListener("resize", this.onWindowResize);
        window.removeEventListener("mousemove", this.onWindowMouseMove);
        window.removeEventListener("keydown", this.onWindowKeyDown);
        if (this.groupMeasureRafId != null) {
            window.cancelAnimationFrame(this.groupMeasureRafId);
            this.groupMeasureRafId = null;
        }
        if (this.groupMeasureTimeoutId != null) {
            window.clearTimeout(this.groupMeasureTimeoutId);
            this.groupMeasureTimeoutId = null;
        }
        if (this.scrollRafId != null) {
            window.cancelAnimationFrame(this.scrollRafId);
            this.scrollRafId = null;
        }
        if (this.scrollCatchDebounceId != null) {
            window.clearTimeout(this.scrollCatchDebounceId);
            this.scrollCatchDebounceId = null;
        }
        if (this.scrollCatchShowDelayId != null) {
            window.clearTimeout(this.scrollCatchShowDelayId);
            this.scrollCatchShowDelayId = null;
        }
    }

    render() {
        return (
            <div id="main_content_wrap" className="outer">
                <div id="main_content" className="inner">
                    {/*<h1>{this.props.pageHeader}</h1>*/}
                    {/*<p>{this.props.pageSubtitle}</p>*/}

                    <div style={{width: "100%"}}>
                        <div
                            style={{
                                display: "flex",
                                flexDirection: "row",
                                flexWrap: "wrap",
                                alignItems: "center",
                                gap: "16px",
                                width: "100%",
                            }}
                        >
                            {this.renderFocusStateSelect()}
                            {this.renderShowToggleSeparator()}
                            {this.renderMultilingualFilterToggle()}
                            {this.renderOnlySelectedToggle()}
                            {this.renderSelectionStatus()}
                            <div style={{marginLeft: "auto"}}>{this.renderExportButtons()}</div>
                        </div>

                        <div ref={this.searchResultsRef} className="search-results" style={{width: "100%"}}>
                        <div style={{width: "100%", marginTop: "12px"}}>
                            <div style={{position: "relative", width: "100%"}}>
                                <TextField
                                    label="Search keywords"
                                    type="text"
                                    variant="outlined"
                                    fullWidth
                                    value={this.state.searchText}
                                    onChange={(e) => this.onSearchTextChanged(e)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Escape") {
                                            e.preventDefault();
                                            this.clearSearch();
                                        }
                                    }}
                                    placeholder="language, country, title, script, format ..."
                                    InputProps={{
                                        style: this.state.searchText
                                            ? {paddingRight: 40}
                                            : undefined,
                                    }}
                                />
                                {this.state.searchText ? (
                                    <IconButton
                                        type="button"
                                        aria-label="Clear search"
                                        size="small"
                                        onMouseDown={(ev) => ev.preventDefault()}
                                        onClick={() => this.clearSearch()}
                                        style={{
                                            position: "absolute",
                                            right: 10,
                                            bottom: 17,
                                            zIndex: 2,
                                            padding: 4,
                                            color: "rgba(0, 0, 0, 0.38)",
                                        }}
                                    >
                                        <span
                                            aria-hidden
                                            style={{
                                                fontWeight: 700,
                                                fontSize: "1.05rem",
                                                lineHeight: 1,
                                                color: "rgba(0, 0, 0, 0.38)",
                                            }}
                                        >
                                            ×
                                        </span>
                                    </IconButton>
                                ) : null}
                            </div>
                        </div>
                        <div
                            style={{
                                display: "flex",
                                flexDirection: "row",
                                flexWrap: "wrap",
                                alignItems: "center",
                                gap: "12px",
                                marginTop: "12px",
                                width: "100%",
                            }}
                        >
                            <section style={{margin: 0, flex: "0 1 auto", minWidth: 0}}>
                                Showing {this.showingSummaryText()}
                            </section>
                            <div
                                style={{
                                    display: "flex",
                                    flexDirection: "row",
                                    flexWrap: "wrap",
                                    alignItems: "center",
                                    gap: "12px",
                                    flexShrink: 0,
                                    marginLeft: "auto",
                                }}
                            >
                                {GROUP_BY_ENABLED && this.renderGroupBySelect()}
                                {this.state.viewMode === ViewMode.GALLERY && this.renderGallerySortSelect()}
                                {this.state.viewMode === ViewMode.LIST && this.renderListColumnPicker()}
                                {this.renderViewModeToggle()}
                                {this.state.viewMode === ViewMode.GALLERY && this.renderGroupNavToggle()}
                            </div>
                        </div>
                        <p/>
                        {this.state.viewMode === ViewMode.GALLERY ? (
                            this.renderGalleryView()
                        ) : (
                            this.renderListView()
                        )}
                        </div>
                    </div>
                    {this.renderScrollCatchUpOverlay()}
                </div>
                {this.renderTooltipToggleFooter()}
                {this.renderLightbox()}
            </div>
        );
    }

    private renderSelectionStatus() {
        const count = this.state.selectedKeys.length;
        if (count === 0) {
            return null;
        }
        const displayedKeys = new Set(
            this.state.displayedTroveItems.map((item) => this.selectionKey(item)),
        );
        const shownCount = this.state.selectedKeys.filter((key) => displayedKeys.has(key)).length;
        let label = `${count} selected`;
        if (shownCount === 0) {
            label = `${count} selected but not shown`;
        } else if (shownCount < count) {
            label = `${count} selected but some are not shown`;
        }
        return (
            <section
                style={{
                    margin: 0,
                    flex: "0 0 auto",
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    gap: "6px",
                }}
            >
                <span>{label}</span>
                <button
                    type="button"
                    className="selection-clear-button"
                    onClick={() => this.clearSelection()}
                    aria-label="Clear all selections"
                    title="Clear all selections"
                >
                    ×
                </button>
            </section>
        );
    }

    private renderOnlySelectedToggle() {
        const count = this.state.selectedKeys.length;
        if (count === 0) {
            return null;
        }
        return (
            <button
                type="button"
                className={`selection-filter-toggle${this.state.onlyShowSelected ? " is-active" : ""}`}
                onClick={() => this.onOnlyShowSelectedChanged(!this.state.onlyShowSelected)}
                aria-pressed={this.state.onlyShowSelected}
                title={this.state.onlyShowSelected ? "Show all titles" : "Show only selected titles"}
            >
                Only Selected
            </button>
        );
    }

    private currentViewItemsInOrder(): TroveItem[] {
        if (this.state.viewMode === ViewMode.LIST) {
            return this.listViewSortedItems();
        }
        return this.sortItemsForGallery(this.state.displayedTroveItems);
    }

    private exportColumns(): ListColumnDef[] {
        // List view obeys the user's column picker; gallery view uses the defaults.
        const keys =
            this.state.viewMode === ViewMode.LIST
                ? this.state.visibleListColumns
                : DEFAULT_LIST_COLUMN_KEYS;
        return LIST_COLUMNS.filter((c) => keys.indexOf(c.key) !== -1);
    }

    /** The "Showing ..." results summary, without the leading "Showing " word. */
    private showingSummaryText(): string {
        const countPart =
            this.state.displayedTroveItems.length === this.state.FocusItemCount
                ? `all ${this.state.FocusItemCount}`
                : `${this.state.displayedTroveItems.length} of ${this.state.FocusItemCount}`;
        return `${countPart} editions of ${this.props.collectionTitle}${this.focusEditionsSuffix()}.`;
    }

    private exportFilenameBase(): string {
        const slug = String(this.props.collectionTitle ?? "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");
        return slug || "export";
    }

    private openCurrentViewInNewTab() {
        const items = this.currentViewItemsInOrder();
        if (items.length === 0) {
            return;
        }
        const tab = window.open("", "_blank");
        if (tab == null) {
            return;
        }
        tab.document.open();
        tab.document.write(this.currentViewPageHtml(items, this.exportColumns()));
        tab.document.close();
    }

    private downloadCsv() {
        const items = this.currentViewItemsInOrder();
        if (items.length === 0) {
            return;
        }
        const csv = this.buildCsv(items, this.exportColumns());
        const blob = new Blob([csv], {type: "text/csv;charset=utf-8"});
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${this.exportFilenameBase()}-export.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    private buildCsv(items: TroveItem[], columns: ListColumnDef[]): string {
        const escapeCell = (value: string): string =>
            /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
        const header = columns.map((col) => escapeCell(col.label)).join(",");
        const rows = items.map((item) =>
            columns.map((col) => escapeCell(this.listSortValue(item, col.key))).join(","),
        );
        return [header, ...rows].join("\r\n");
    }

    private currentViewPageHtml(items: TroveItem[], columns: ListColumnDef[]): string {
        const esc = (value: unknown): string =>
            String(value ?? "")
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;");
        const headerCells = columns.map((col) => `<th>${esc(col.label)}</th>`).join("");
        const rows = items
            .map((item) => {
                const lp = item.littlePrinceItem;
                const cells = columns
                    .map((col) => {
                        if (col.key === "thumbnail") {
                            const thumb =
                                lp.smallImageUrl != null && String(lp.smallImageUrl).trim() !== ""
                                    ? `<img class="thumb" src="${esc(bustImageUrl(lp.smallImageUrl))}" alt="${esc(lp.title)}" />`
                                    : "";
                            return `<td class="thumb-cell">${thumb}</td>`;
                        }
                        return `<td>${esc(this.listSortValue(item, col.key))}</td>`;
                    })
                    .join("");
                return `<tr>${cells}</tr>`;
            })
            .join("");
        const summary = this.showingSummaryText().replace(/\.$/, "");
        const title = summary.charAt(0).toUpperCase() + summary.slice(1);
        return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<style>
  body { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; margin: 24px; color: #1a1a1a; }
  h1 { font-size: 1.25rem; margin: 0 0 16px; }
  table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
  th, td { text-align: left; padding: 6px 10px; border-bottom: 1px solid #e2e2e2; vertical-align: top; }
  th { background: #f4f4f4; font-weight: 700; }
  td.thumb-cell { width: 60px; }
  img.thumb { display: block; width: 50px; height: auto; }
</style>
</head>
<body>
<h1>${esc(title)}</h1>
<table>
<thead>
<tr>${headerCells}</tr>
</thead>
<tbody>
${rows}
</tbody>
</table>
</body>
</html>`;
    }

    private renderExportButtons() {
        const disabled = this.state.displayedTroveItems.length === 0;
        const iconClass = "export-action-button__icon";
        return (
            <div style={{display: "flex", flexDirection: "row", alignItems: "center", gap: "8px"}}>
                <button
                    type="button"
                    className="export-action-button"
                    onClick={() => this.openCurrentViewInNewTab()}
                    disabled={disabled}
                    title="Open the current view in a new tab"
                >
                    Summary
                    <OpenInNew className={iconClass} aria-hidden />
                </button>
                <button
                    type="button"
                    className="export-action-button"
                    onClick={() => this.downloadCsv()}
                    disabled={disabled}
                    title="Download the current view as CSV"
                >
                    CSV
                    <GetApp className={iconClass} aria-hidden />
                </button>
            </div>
        );
    }

    private isFooterVisible(): boolean {
        return this.state.footerPinned || this.state.resultsScrollTopButtonPointerNear;
    }

    private renderTooltipToggleFooter() {
        const enabled = this.state.tooltipsEnabled;
        const footerVisible = this.isFooterVisible();
        return (
            <footer className={`showcase-tooltip-footer${footerVisible ? " is-visible" : ""}`} aria-label="Results controls">
                <div className="showcase-tooltip-footer__inner">
                    <div className="showcase-tooltip-controls">
                        <button
                            type="button"
                            className="showcase-tooltip-footer__button"
                            onClick={() => this.toggleTooltipsEnabled()}
                            aria-pressed={!enabled}
                            title={enabled ? "Disable tooltips" : "Enable tooltips"}
                        >
                            {enabled ? "Disable tooltips" : "Enable tooltips"}
                        </button>
                        {enabled && (
                            <label className="showcase-tooltip-delay-label">
                                <span>Delay</span>
                                <input
                                    type="range"
                                    className="showcase-tooltip-delay-slider"
                                    min={0}
                                    max={1000}
                                    step={50}
                                    value={this.state.tooltipDelayMs}
                                    onChange={(e) => this.setState({tooltipDelayMs: Number(e.target.value)})}
                                    aria-label="Tooltip delay"
                                />
                                <span className="showcase-tooltip-delay-value">{this.state.tooltipDelayMs}ms</span>
                            </label>
                        )}
                    </div>
                    <span className="showcase-tooltip-footer__related-links">
                        <span className="showcase-tooltip-footer__related-links-label">Related Links:</span>
                        <a
                            href="https://petit-prince-collection.com/lang/intro.php?lang=en"
                            target="_blank"
                            rel="noreferrer"
                            className="showcase-tooltip-footer__link"
                        >
                            PP Home
                        </a>
                        <span className="showcase-tooltip-footer__related-links-separator" aria-hidden="true">·</span>
                        <a
                            href="https://petit-prince-collection.com/lang/doubles_autres.php?lang=en"
                            target="_blank"
                            rel="noreferrer"
                            className="showcase-tooltip-footer__link"
                        >
                            PP Dups
                        </a>
                        <span className="showcase-tooltip-footer__related-links-separator" aria-hidden="true">·</span>
                        <a
                            href="https://editiontintenfass.de/en/catalog#Thema=LPP"
                            target="_blank"
                            rel="noreferrer"
                            className="showcase-tooltip-footer__link"
                        >
                            Edition Tintenfaß
                        </a>
                    </span>
                    {this.renderResultsScrollTopButton(true)}
                    <button
                        type="button"
                        className={`showcase-tooltip-footer__pin${this.state.footerPinned ? " is-active" : ""}`}
                        onClick={() => this.setState((prev) => ({footerPinned: !prev.footerPinned}))}
                        aria-pressed={this.state.footerPinned}
                        aria-label={this.state.footerPinned ? "Unpin footer" : "Pin footer"}
                        title={this.state.footerPinned ? "Unpin footer" : "Pin footer"}
                    >
                        <span
                            aria-hidden
                            className="showcase-tooltip-footer__pin-image"
                            style={{
                                WebkitMaskImage: `url(${this.state.footerPinned ? pinnedIcon : unpinnedIcon})`,
                                maskImage: `url(${this.state.footerPinned ? pinnedIcon : unpinnedIcon})`,
                            }}
                        />
                    </button>
                </div>
            </footer>
        );
    }

    private renderLightbox() {
        const image = this.state.lightboxImage;
        if (image == null) {
            return null;
        }
        return (
            <div
                className="showcase-lightbox"
                role="dialog"
                aria-modal="true"
                aria-label={image.title ? `Large image: ${image.title}` : "Large image"}
                onClick={() => this.closeLightbox()}
            >
                <div className="showcase-lightbox__chrome">
                    <button
                        type="button"
                        className="showcase-lightbox__close"
                        onClick={(event) => {
                            event.stopPropagation();
                            this.closeLightbox();
                        }}
                        aria-label="Close large image"
                        title="Close"
                    >
                        ×
                    </button>
                </div>
                <div
                    className="showcase-lightbox__content"
                    onClick={(event) => event.stopPropagation()}
                >
                    <div className="showcase-lightbox__media-column">
                        <img
                            className="showcase-lightbox__image"
                            src={image.url}
                            alt={image.title}
                        />
                        {image.links.length > 0 && (
                            <div className="showcase-lightbox__links">
                                {image.links.map((link) =>
                                    link.opensInLightbox ? (
                                        <button
                                            key={`${image.url}-${link.label}-${link.url}`}
                                            type="button"
                                            className="showcase-lightbox__link-button"
                                            onClick={() => this.openLightbox(link.url, link.label, image.links, image.troveItem)}
                                        >
                                            {link.label}
                                        </button>
                                    ) : (
                                        <a
                                            key={`${image.url}-${link.label}-${link.url}`}
                                            className="showcase-lightbox__link-button"
                                            href={link.url}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            {link.label}
                                        </a>
                                    ),
                                )}
                            </div>
                        )}
                    </div>
                    {image.troveItem != null && (
                        <div className="showcase-lightbox__details">
                            {this.renderTroveItemTextDetails(image.troveItem)}
                        </div>
                    )}
                </div>
            </div>
        );
    }

    private openLightbox(url: string, title: string, links: LightboxLink[] = [], troveItem: TroveItem | null = null) {
        this.setState({lightboxImage: {url, title, links, troveItem}});
    }

    private closeLightbox() {
        if (this.state.lightboxImage == null) {
            return;
        }
        this.setState({lightboxImage: null});
    }

    /** Returns tooltip enter-transition duration (ms), logarithmically scaled with delay.
     *  delay=0 → 0ms (instant); delay=1800 → ~225ms (MUI Grow default). */
    private tooltipTransitionTimeout(): number {
        const delay = this.state.tooltipDelayMs;
        if (delay === 0) return 0;
        return Math.round(225 * Math.log(1 + delay) / Math.log(1 + 1000));
    }

    private toggleTooltipsEnabled() {
        this.setState((prev) => {
            const nextEnabled = !prev.tooltipsEnabled;
            return {
                tooltipsEnabled: nextEnabled,
                tooltipDismissNonce: prev.tooltipDismissNonce + (nextEnabled ? 0 : 1),
                tooltipHoverLockedImageKey: null,
            };
        });
    }

    private updateResultsScrollTopButtonVisibility() {
        const root = this.searchResultsRef.current;
        let show = false;
        if (root != null && this.state.displayedTroveItems.length > 0) {
            const rect = root.getBoundingClientRect();
            const scrolledPastResultsTop = rect.top < -24;
            const resultsStillOnScreen = rect.bottom > window.innerHeight * 0.2;
            show = scrolledPastResultsTop && resultsStillOnScreen;
        }
        if (show !== this.state.showResultsScrollTopButton) {
            this.setState({ showResultsScrollTopButton: show });
        }
    }

    private updateResultsScrollTopButtonPointerProximity(_clientX: number, clientY: number) {
        const near = clientY >= window.innerHeight - 100;
        if (near !== this.state.resultsScrollTopButtonPointerNear) {
            this.setState({resultsScrollTopButtonPointerNear: near});
        }
    }

    private scrollResultsToTop() {
        const root = this.searchResultsRef.current;
        if (root == null) {
            return;
        }
        const top = Math.max(0, window.scrollY + root.getBoundingClientRect().top - 10);
        window.scrollTo({top, behavior: "smooth"});
    }

    private renderResultsScrollTopButton(inFooter = false) {
        if (!this.state.showResultsScrollTopButton) {
            return null;
        }
        const visible = this.isFooterVisible();
        const dockClass = inFooter
            ? `results-scroll-top-dock in-footer${visible ? " is-visible" : ""}`
            : `results-scroll-top-dock${visible ? " is-visible" : ""}`;
        return (
            <div
                ref={this.resultsScrollTopDockRef}
                className={dockClass}
            >
                <button
                    type="button"
                    className="results-scroll-top-button"
                    onClick={() => this.scrollResultsToTop()}
                    aria-label="Scroll result set to top"
                    title="Back to top"
                    tabIndex={visible ? 0 : -1}
                    aria-hidden={!visible}
                >
                    <KeyboardArrowUp fontSize="small" />
                </button>
            </div>
        );
    }

    private onWindowMouseMove = (event: MouseEvent) => {
        this.lastPointerClientPos = {x: event.clientX, y: event.clientY};
        this.updateResultsScrollTopButtonPointerProximity(event.clientX, event.clientY);
    };

    private onWindowKeyDown = (event: KeyboardEvent) => {
        if (event.key !== "Escape") {
            return;
        }
        if (this.state.lightboxImage != null) {
            this.closeLightbox();
            return;
        }
        this.setState((prev) => ({
            tooltipDismissNonce: prev.tooltipDismissNonce + 1,
            tooltipHoverLockedImageKey: this.currentHoveredImageTooltipKey,
        }));
    };

    private onImageTooltipMouseEnter(imageKey: string) {
        this.currentHoveredImageTooltipKey = imageKey;
    }

    private onImageTooltipMouseLeave(imageKey: string) {
        if (this.currentHoveredImageTooltipKey === imageKey) {
            this.currentHoveredImageTooltipKey = null;
        }
        if (this.state.tooltipHoverLockedImageKey === imageKey) {
            this.setState({tooltipHoverLockedImageKey: null});
        }
    }

    private noteScrollCatchUpActivity() {
        if (this.state.displayedTroveItems.length === 0) {
            return;
        }
        this.scrollCatchGen++;
        const scheduledFor = this.scrollCatchGen;
        if (!this.resultsScrollCatchSpinnerActive && this.scrollCatchShowDelayId == null) {
            this.scrollCatchShowDelayId = window.setTimeout(() => {
                this.scrollCatchShowDelayId = null;
                if (scheduledFor !== this.scrollCatchGen || this.resultsScrollCatchSpinnerActive) {
                    return;
                }
                this.resultsScrollCatchSpinnerActive = true;
                this.setState({resultsScrollCatchUp: true});
            }, SCROLL_CATCH_UP_SHOW_DELAY_MS);
        }
        if (this.scrollCatchDebounceId != null) {
            window.clearTimeout(this.scrollCatchDebounceId);
        }
        this.scrollCatchDebounceId = window.setTimeout(() => {
            this.scrollCatchDebounceId = null;
            if (scheduledFor !== this.scrollCatchGen) {
                return;
            }
            void this.whenVisibleImagesSettled().then(() => {
                if (scheduledFor !== this.scrollCatchGen) {
                    return;
                }
                if (this.scrollCatchShowDelayId != null) {
                    window.clearTimeout(this.scrollCatchShowDelayId);
                    this.scrollCatchShowDelayId = null;
                }
                this.resultsScrollCatchSpinnerActive = false;
                if (this.state.resultsScrollCatchUp) {
                    this.setState({resultsScrollCatchUp: false});
                }
            });
        }, SCROLL_CATCH_UP_SETTLE_DEBOUNCE_MS);
    }

    private whenVisibleImagesSettled(): Promise<void> {
        const root = this.searchResultsRef.current;
        if (root == null) {
            return Promise.resolve();
        }
        const imgs = Array.from(root.querySelectorAll<HTMLImageElement>("img"));
        const margin = Math.round(window.innerHeight * 0.5);
        const vTop = -margin;
        const vBottom = window.innerHeight + margin;
        const visiblePending = imgs.filter((img) => {
            const r = img.getBoundingClientRect();
            if (r.bottom < vTop || r.top > vBottom) {
                return false;
            }
            return !img.complete;
        });
        if (visiblePending.length === 0) {
            return Promise.resolve();
        }
        return Promise.all(
            visiblePending.map(
                (img) =>
                    new Promise<void>((resolve) => {
                        const done = () => resolve();
                        img.addEventListener("load", done, {once: true});
                        img.addEventListener("error", done, {once: true});
                    }),
            ),
        ).then(() => undefined);
    }

    private renderScrollCatchUpOverlay() {
        if (!this.state.resultsScrollCatchUp) {
            return null;
        }
        return (
            <div
                className="showcase-scroll-catchup"
                style={{
                    position: "fixed",
                    left: 0,
                    right: 0,
                    bottom: 86,
                    display: "flex",
                    justifyContent: "center",
                    pointerEvents: "none",
                    zIndex: 1200,
                }}
            >
                <div
                    role="status"
                    aria-live="polite"
                    aria-label="Loading covers"
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "10px 14px",
                        borderRadius: 999,
                        backgroundColor: "rgba(242, 242, 242, 0.94)",
                        boxShadow: "0 1px 6px rgba(0, 0, 0, 0.12)",
                    }}
                >
                    <CircularProgress size={26} thickness={4} color="primary" />
                </div>
            </div>
        );
    }

    private clearSearch() {
        this.setState({searchText: ""});
        this.search("", this.state.focusState);
    }

    private onSearchTextChanged(e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) {
        this.setState({
            searchText: e.target.value
        });
        this.search(e.currentTarget.value, this.state.focusState);
    }

    private applyFocusState(newFocusState: FocusState) {
        const groupByOwnedDisabled =
            newFocusState === FocusState.OWNED || newFocusState === FocusState.WANTED;
        this.setState((prev) => ({
            focusState: newFocusState,
            groupBy:
                groupByOwnedDisabled && prev.groupBy === "owned" ? "none" : prev.groupBy,
        }));
        this.setFocus(newFocusState);
        this.search(this.state.searchText, newFocusState);
    }

    /** Mutually-exclusive focus toggle. Re-clicking the active button clears
     *  back to the default OWNED view (no button selected). */
    private toggleFocusState(target: FocusState) {
        const next = this.state.focusState === target ? FocusState.OWNED : target;
        this.applyFocusState(next);
    }

    /** Trailing clause for the results count, reflecting the active focus. */
    private focusEditionsSuffix(): string {
        switch (this.state.focusState) {
            case FocusState.WANTED:
                return " that I am looking for";
            case FocusState.DUPLICATES:
                return " that I can trade or sell";
            case FocusState.ALL:
                return " - ones that I own, and ones that I am looking for";
            case FocusState.OWNED:
            default:
                return " that I own";
        }
    }

    private onCaptionModeChanged(e: React.ChangeEvent<{ name?: string; value: unknown }>) {
        this.setState({captionMode: e.target.value as CaptionMode});
    }

    private setViewMode(mode: ViewMode) {
        this.setState({viewMode: mode});
    }

    private gallerySortParts(by: GallerySortBy): {
        field: "language" | "title" | "year" | "dateAdded";
        asc: boolean;
    } {
        switch (by) {
            case "languageAsc":
                return {field: "language", asc: true};
            case "languageDesc":
                return {field: "language", asc: false};
            case "titleAsc":
                return {field: "title", asc: true};
            case "titleDesc":
                return {field: "title", asc: false};
            case "yearAsc":
                return {field: "year", asc: true};
            case "yearDesc":
                return {field: "year", asc: false};
            case "dateAddedAsc":
                return {field: "dateAdded", asc: true};
            case "dateAddedDesc":
                return {field: "dateAdded", asc: false};
            default:
                return {field: "title", asc: true};
        }
    }

    private renderGallerySortSelect() {
        const { hasLanguageData, hasYearData, hasDateAddedData } = this.dataAvailability();
        return (
            <FormControl variant="outlined" style={{minWidth: 240, margin: 0}}>
                <InputLabel id="showcase-gallery-sort-label">Sort gallery by</InputLabel>
                <Select
                    labelId="showcase-gallery-sort-label"
                    value={this.state.gallerySortBy}
                    onChange={(e) =>
                        this.setState({gallerySortBy: e.target.value as GallerySortBy})
                    }
                    label="Sort gallery by"
                >
                    {hasLanguageData && <MenuItem value="languageAsc">Language ↑</MenuItem>}
                    {hasLanguageData && <MenuItem value="languageDesc">Language ↓</MenuItem>}
                    <MenuItem value="titleAsc">Title ↑</MenuItem>
                    <MenuItem value="titleDesc">Title ↓</MenuItem>
                    {hasYearData && <MenuItem value="yearAsc">Year ↑</MenuItem>}
                    {hasYearData && <MenuItem value="yearDesc">Year ↓</MenuItem>}
                    {hasDateAddedData && <MenuItem value="dateAddedAsc">Date added ↑</MenuItem>}
                    {hasDateAddedData && <MenuItem value="dateAddedDesc">Date added ↓</MenuItem>}
                </Select>
            </FormControl>
        );
    }

    private isDefaultListColumns(): boolean {
        const selected = this.state.visibleListColumns;
        return (
            selected.length === DEFAULT_LIST_COLUMN_KEYS.length &&
            DEFAULT_LIST_COLUMN_KEYS.every((k) => selected.indexOf(k) !== -1)
        );
    }

    private resetListColumnsToDefault() {
        this.setVisibleListColumns([...DEFAULT_LIST_COLUMN_KEYS]);
    }

    private renderListColumnPicker() {
        const selected = this.state.visibleListColumns;
        return (
            <div style={{display: "flex", flexDirection: "row", alignItems: "center", gap: "8px"}}>
                <FormControl variant="outlined" style={{minWidth: 200, margin: 0}}>
                    <InputLabel id="showcase-list-columns-label">Columns</InputLabel>
                    <Select
                        labelId="showcase-list-columns-label"
                        multiple
                        value={selected}
                        onChange={(e) => this.setVisibleListColumns(e.target.value as ListSortColumn[])}
                        label="Columns"
                        renderValue={(value) => {
                            const arr = value as ListSortColumn[];
                            if (arr.length === LIST_COLUMNS.length) {
                                return "All columns";
                            }
                            return `${arr.length} of ${LIST_COLUMNS.length} columns`;
                        }}
                    >
                        {LIST_COLUMNS.map((col) => (
                            <MenuItem key={col.key} value={col.key}>
                                <Checkbox checked={selected.indexOf(col.key) !== -1} />
                                <ListItemText primary={col.label} />
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>
                <Button
                    variant="outlined"
                    size="small"
                    onClick={() => this.resetListColumnsToDefault()}
                    disabled={this.isDefaultListColumns()}
                    title="Reset columns to the default set"
                >
                    Reset
                </Button>
            </div>
        );
    }

    private parseYearForSort(y: string | undefined): number | null {
        if (y == null) {
            return null;
        }
        const m = String(y).match(/\d{1,4}/);
        if (m) {
            const n = parseInt(m[0], 10);
            if (!Number.isNaN(n)) {
                return n;
            }
        }
        return null;
    }

    /**
     * Milliseconds since epoch for the date in a "date-added" value, or null if
     * missing/unparseable. This sorts purely by the underlying date, independent of
     * how the "Acquired:" blurb is rendered. Built so it tolerates the assorted
     * formats present in the data, e.g. "2019-07-04", "2021-06", "August 2022",
     * "Sept 17, 2022", "Apr 8 2025". All values are anchored at UTC noon so ordering
     * is consistent across browsers (Safari quirks) regardless of precision.
     */
    private parseDateAddedMs(raw: string | undefined): number | null {
        if (raw == null || !String(raw).trim()) {
            return null;
        }
        const s = String(raw).trim();
        const utcNoon = (year: number, month: number, day: number): number | null => {
            const t = Date.UTC(year, month, day, 12, 0, 0, 0);
            return Number.isNaN(t) ? null : t;
        };

        // ISO date or year-month, e.g. "2019-07-04" or "2021-06".
        const iso = s.match(/(\d{4})-(\d{2})(?:-(\d{2}))?/);
        if (iso) {
            return utcNoon(Number(iso[1]), Number(iso[2]) - 1, iso[3] != null ? Number(iso[3]) : 1);
        }

        // Month name + optional day + year, e.g. "Sept 17, 2022", "Apr 8 2025", "August 2022".
        const monthIndex: Record<string, number> = {
            jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
            jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
        };
        const named = s.match(/([A-Za-z]{3,})\.?\s+(?:(\d{1,2})(?:st|nd|rd|th)?\s*,?\s+)?(\d{4})/);
        if (named) {
            const month = monthIndex[named[1].toLowerCase().slice(0, 3)];
            if (month != null) {
                return utcNoon(Number(named[3]), month, named[2] != null ? Number(named[2]) : 1);
            }
        }

        // Bare year, e.g. "2021".
        const yearOnly = s.match(/\b(\d{4})\b/);
        if (yearOnly) {
            return utcNoon(Number(yearOnly[1]), 0, 1);
        }

        const t = Date.parse(s);
        return Number.isNaN(t) ? null : t;
    }

    private compareTroveItemsForGallery(a: TroveItem, b: TroveItem, by: GallerySortBy): number {
        const lpA = a.littlePrinceItem;
        const lpB = b.littlePrinceItem;
        const {field, asc} = this.gallerySortParts(by);
        let cmp = 0;
        switch (field) {
            case "language":
                cmp = this.effectiveLanguageLabel(a).localeCompare(this.effectiveLanguageLabel(b), undefined, {
                    numeric: true,
                    sensitivity: "base",
                });
                break;
            case "title":
                cmp = (lpA.title ?? "").localeCompare(lpB.title ?? "", undefined, {
                    numeric: true,
                    sensitivity: "base",
                });
                break;
            case "year": {
                const na = this.parseYearForSort(lpA.year);
                const nb = this.parseYearForSort(lpB.year);
                if (na != null && nb != null) {
                    cmp = na - nb;
                } else if (na == null && nb == null) {
                    cmp = 0;
                } else {
                    cmp = na == null ? 1 : -1;
                }
                break;
            }
            case "dateAdded": {
                const da = this.parseDateAddedMs(lpA["date-added"]);
                const db = this.parseDateAddedMs(lpB["date-added"]);
                // Missing dates always sort to the end, regardless of sort direction.
                if (da == null || db == null) {
                    if (da == null && db == null) break;
                    return da == null ? 1 : -1;
                }
                cmp = da - db;
                break;
            }
            default:
                break;
        }
        if (cmp !== 0) {
            return asc ? cmp : -cmp;
        }
        return (lpA.title ?? "").localeCompare(lpB.title ?? "", undefined, {numeric: true, sensitivity: "base"});
    }

    private sortItemsForGallery(items: TroveItem[]): TroveItem[] {
        const by = this.state.gallerySortBy;
        return items.slice().sort((a, b) => this.compareTroveItemsForGallery(a, b, by));
    }

    private renderCaptionModeSelect() {
        return (
            <FormControlLabel
                style={{margin: 0}}
                label=""
                control={
                    <Select
                        value={this.state.captionMode}
                        onChange={(e: any) => this.onCaptionModeChanged(e)}
                        color="primary"
                    >
                        <MenuItem value={CaptionMode.TITLES}>Show Titles</MenuItem>
                        <MenuItem value={CaptionMode.LANGUAGES}>Show Languages</MenuItem>
                    </Select>
                }
            />
        );
    }

    private dataAvailability(): {
        hasLanguageData: boolean;
        hasYearData: boolean;
        hasDateAddedData: boolean;
        hasScriptData: boolean;
        hasOwnedData: boolean;
    } {
        const items = this.state.troveItems;
        const hasLanguageData = items.some(i => {
            const pairs = i.littlePrinceItem.langPairs;
            return pairs?.some(p => p.lang != null && String(p.lang).trim() !== "") ?? false;
        });
        const hasYearData = items.some(i => {
            const y = i.littlePrinceItem.year;
            return y != null && String(y).trim() !== "";
        });
        const hasDateAddedData = items.some(i => {
            const d = i.littlePrinceItem["date-added"];
            return d != null && String(d).trim() !== "";
        });
        const hasScriptData = items.some(i => {
            const lp = i.littlePrinceItem;
            const hasScriptField = lp.script != null && String(lp.script).trim() !== "";
            const hasScriptsArray = lp.scripts?.some(s => String(s ?? "").trim() !== "") ?? false;
            return hasScriptField || hasScriptsArray;
        });
        const { showOwnedWanted } = this.focusSelectOptions();
        return { hasLanguageData, hasYearData, hasDateAddedData, hasScriptData, hasOwnedData: showOwnedWanted };
    }

    private focusSelectOptions(): { showOwnedWanted: boolean; showDuplicates: boolean } {
        const items = this.state.troveItems;
        const ownedValues = new Set(items.map(i => this.editionOwnedDefaultTrue(i.littlePrinceItem)));
        const showOwnedWanted = ownedValues.size > 1;
        const showDuplicates = items.some(i => (i.littlePrinceItem.quantity ?? 1) > 1);
        return { showOwnedWanted, showDuplicates };
    }

    private renderFocusStateSelect() {
        const { showOwnedWanted, showDuplicates } = this.focusSelectOptions();
        if (!showOwnedWanted && !showDuplicates) return null;
        const toggle = (target: FocusState, label: string, longLabel: string) => (
            <button
                type="button"
                className={`show-toggle-pill${this.state.focusState === target ? " is-active" : ""}`}
                onClick={() => this.toggleFocusState(target)}
                aria-pressed={this.state.focusState === target}
                title={longLabel}
            >
                {label}
            </button>
        );
        return (
            <div style={{display: "flex", flexDirection: "row", alignItems: "center", gap: "6px"}}>
                <span>Show:</span>
                {showOwnedWanted && toggle(FocusState.WANTED, "Wanted", "Show editions that I'm looking for")}
                {showDuplicates && toggle(FocusState.DUPLICATES, "Dups", "Show editions of which I have extras to trade or sell")}
                {showOwnedWanted && toggle(FocusState.ALL, "All", "Show all editions, regardless of whether I own them or am looking for them")}
            </div>
        );
    }

    private renderShowToggleSeparator() {
        const { showOwnedWanted, showDuplicates } = this.focusSelectOptions();
        const hasFocusToggles = showOwnedWanted || showDuplicates;
        const hasMultilingual = this.state.troveItems.some((i) => this.isMultilingualEdition(i));
        if (!hasFocusToggles || !hasMultilingual) {
            return null;
        }
        return <span className="show-toggle-separator" aria-hidden="true">·</span>;
    }

    private renderMultilingualFilterToggle() {
        const hasMultilingual = this.state.troveItems.some(i => this.isMultilingualEdition(i));
        if (!hasMultilingual) return null;
        const active = this.state.onlyMultilingualEditions;
        return (
            <button
                type="button"
                className={`show-toggle-pill${active ? " is-active" : ""}`}
                onClick={() => this.onOnlyMultilingualEditionsChanged(!active)}
                aria-pressed={active}
                title={active ? "Show all editions" : "Show only multilingual editions"}
            >
                Only multilingual
            </button>
        );
    }

    private onOnlyMultilingualEditionsChanged(checked: boolean) {
        this.setState({onlyMultilingualEditions: checked}, () => {
            this.search(this.state.searchText, this.state.focusState);
        });
    }

    private renderGroupBySelect() {
        const { hasLanguageData, hasYearData, hasScriptData, hasOwnedData } = this.dataAvailability();
        if (!hasLanguageData && !hasYearData && !hasScriptData && !hasOwnedData) return null;
        return (
            <FormControl variant="outlined" style={{minWidth: 160, margin: 0}}>
                <InputLabel id="showcase-group-by-label">Group by</InputLabel>
                <Select
                    labelId="showcase-group-by-label"
                    value={this.state.groupBy}
                    onChange={(e) => this.setState({groupBy: e.target.value as GroupByOption})}
                    label="Group by"
                >
                    <MenuItem value="none">None</MenuItem>
                    {hasLanguageData && <MenuItem value="language">Language</MenuItem>}
                    {hasYearData && <MenuItem value="year">Year</MenuItem>}
                    {hasScriptData && <MenuItem value="script">Script</MenuItem>}
                    {hasOwnedData && (
                        <MenuItem
                            value="owned"
                            disabled={
                                this.state.focusState === FocusState.OWNED ||
                                this.state.focusState === FocusState.WANTED
                            }
                        >
                            Owned
                        </MenuItem>
                    )}
                </Select>
            </FormControl>
        );
    }

    private renderGroupNavToggle() {
        // If both navigator features are disabled, don't show the toggle at all
        if (!GROUP_BY_ENABLED && !SORT_NAV_ENABLED) {
            return null;
        }
        const navigatorSubject = this.groupNavigatorSubjectLabel();
        const navCouldBeVisible = this.state.groupBy !== "none" || SORT_NAV_ENABLED;
        const shown = this.state.showGroupNavigator && navCouldBeVisible;
        const toggleLabel = `${shown ? "Hide" : "Show"} ${navigatorSubject} Navigator`;
        const border = "1px solid rgba(0, 0, 0, 0.23)";
        const selectedBg = "rgba(63, 81, 181, 0.12)";
        const iconStyle: React.CSSProperties = {display: "block", width: 24, height: 24};
        return (
            <div
                role="group"
                aria-label={`${navigatorSubject} navigator toggle`}
                style={{
                    display: "flex",
                    flexDirection: "row",
                    border,
                    borderRadius: 4,
                    overflow: "hidden",
                    width: "fit-content",
                    flexShrink: 0,
                }}
            >
                <Tooltip
                    key={`right-nav-toggle-tooltip-${this.state.tooltipDismissNonce}`}
                    title={<span style={{fontSize: "0.98rem"}}>{toggleLabel}</span>}
                >
                    <IconButton
                        aria-label={toggleLabel}
                        aria-pressed={shown}
                        onClick={() => this.setState((prev) => ({showGroupNavigator: !prev.showGroupNavigator}))}
                        color={shown ? "primary" : "default"}
                        size="small"
                        disabled={!navCouldBeVisible}
                        style={{
                            borderRadius: 0,
                            padding: 8,
                            minWidth: 44,
                            backgroundColor: shown ? selectedBg : undefined,
                        }}
                    >
                        <svg viewBox="0 0 24 24" aria-hidden focusable="false" style={iconStyle}>
                            <rect x="3" y="4" width="15" height="4" fill="currentColor" />
                            <rect x="3" y="9" width="15" height="4" fill="currentColor" />
                            <rect x="3" y="14" width="15" height="4" fill="currentColor" />
                            <rect x="20" y="3" width="4" height="18" fill="currentColor" />
                        </svg>
                    </IconButton>
                </Tooltip>
            </div>
        );
    }

    private groupNavigatorSubjectLabel(): string {
        switch (this.state.groupBy) {
            case "language":
                return "Group";
            case "year":
                return "Group";
            case "script":
                return "Group";
            case "owned":
                return "Group";
            case "none": {
                const {field} = this.gallerySortParts(this.state.gallerySortBy);
                switch (field) {
                    case "language":
                        return "Language";
                    case "title":
                        return "Title";
                    case "year":
                        return "Year";
                    case "dateAdded":
                        return "Date Added";
                    default:
                        return "Group";
                }
            }
            default:
                return "Group";
        }
    }

    private isGroupNavigatorEnabled(): boolean {
        if (this.state.viewMode !== ViewMode.GALLERY) return false;
        if (!this.state.showGroupNavigator) return false;
        if (this.state.groupBy !== "none") return true;
        return SORT_NAV_ENABLED;
    }

    private sortNavGroupsForCurrentView(items: TroveItem[]): Array<{label: string; items: TroveItem[]}> {
        const {field} = this.gallerySortParts(this.state.gallerySortBy);
        const getLabel = (item: TroveItem): string => {
            const lp = item.littlePrinceItem;
            if (field === "language") {
                const label = this.effectiveLanguageLabel(item).trim();
                return label || "(unknown language)";
            }
            if (field === "title") {
                const first = (lp.title ?? "").trim().charAt(0).toUpperCase();
                return first || "#";
            }
            if (field === "year") {
                const raw = lp.year;
                return raw != null && String(raw).trim() !== "" ? String(raw).trim() : "(no year)";
            }
            // dateAdded — take the 4-digit year prefix
            const raw = lp["date-added"];
            return raw != null && String(raw).trim() !== ""
                ? String(raw).trim().substring(0, 4)
                : "(no date)";
        };
        const groups = new Map<string, TroveItem[]>();
        for (const item of items) {
            const label = getLabel(item);
            const existing = groups.get(label);
            if (existing) existing.push(item);
            else groups.set(label, [item]);
        }
        // Preserve order of first appearance (items are already sorted)
        const seen = new Set<string>();
        const result: Array<{label: string; items: TroveItem[]}> = [];
        for (const item of items) {
            const label = getLabel(item);
            if (!seen.has(label)) {
                seen.add(label);
                result.push({label, items: groups.get(label)!});
            }
        }
        return result;
    }

    private setGroupSectionRef = (label: string, el: HTMLElement | null) => {
        if (el == null) {
            this.groupSectionRefs.delete(label);
            return;
        }
        this.groupSectionRefs.set(label, el);
    };

    private setGroupNavButtonRef = (label: string, el: HTMLButtonElement | null) => {
        if (el == null) {
            this.groupNavButtonRefs.delete(label);
            return;
        }
        this.groupNavButtonRefs.set(label, el);
    };

    /** Live layout (e.g. images loading) moves section tops; keep scroll math in sync. */
    private refreshGroupNavMarkerTops(markers: GroupNavMarker[]): GroupNavMarker[] {
        const next = markers.map((m) => {
            const el = this.groupSectionRefs.get(m.label);
            if (el == null) {
                return m;
            }
            return {
                label: m.label,
                documentTop: window.scrollY + el.getBoundingClientRect().top,
            };
        });
        return next.slice().sort((a, b) => a.documentTop - b.documentTop);
    }

    private onWindowResize = () => {
        this.updateResultsScrollTopButtonVisibility();
        if (!this.isGroupNavigatorEnabled()) {
            return;
        }
        this.scheduleGroupNavigatorMeasure();
    };

    private onWindowScroll = () => {
        this.updateResultsScrollTopButtonVisibility();
        this.noteScrollCatchUpActivity();
        if (!this.isGroupNavigatorEnabled()) {
            return;
        }
        if (this.scrollRafId != null) {
            return;
        }
        this.scrollRafId = window.requestAnimationFrame(() => {
            this.scrollRafId = null;
            this.updateNavigatorFromScroll();
        });
    };

    private scheduleGroupNavigatorMeasure() {
        if (this.groupMeasureRafId != null) {
            window.cancelAnimationFrame(this.groupMeasureRafId);
        }
        this.groupMeasureRafId = window.requestAnimationFrame(() => {
            this.groupMeasureRafId = null;
            this.measureGroupNavigator();
        });
        if (this.groupMeasureTimeoutId != null) {
            window.clearTimeout(this.groupMeasureTimeoutId);
        }
        // Late pass catches image load reflow so marker spacing stays accurate.
        this.groupMeasureTimeoutId = window.setTimeout(() => {
            this.groupMeasureTimeoutId = null;
            this.measureGroupNavigator();
        }, 250);
    }

    /** Section anchors in document order (scroll position), used to pick the active label. */
    private buildGroupNavMarkersFromRefs(): GroupNavMarker[] {
        const measured: GroupNavMarker[] = this.renderedGroupLabels
            .map((label) => {
                const el = this.groupSectionRefs.get(label);
                if (el == null) {
                    return null;
                }
                return {
                    label,
                    documentTop: window.scrollY + el.getBoundingClientRect().top,
                };
            })
            .filter((m): m is GroupNavMarker => m != null);
        measured.sort((a, b) => a.documentTop - b.documentTop);
        return measured;
    }

    /** Which section header is at or above the focal line (~upper third of the viewport). */
    private computeActiveGroupLabelFromMarkers(markers: GroupNavMarker[]): string | null {
        if (markers.length === 0) {
            return null;
        }
        const focusLine = window.scrollY + window.innerHeight * 0.35;
        let activeLabel = markers[0].label;
        for (const marker of markers) {
            if (marker.documentTop <= focusLine) {
                activeLabel = marker.label;
            } else {
                break;
            }
        }
        return activeLabel;
    }

    /**
     * Rail dot position along the sidebar: match the active label's index in the nav list.
     * (Using scroll distance in the main document made the dot drift away from the letter
     * buttons, which are evenly spaced in the rail column.)
     */
    private progressForActiveLabel(activeLabel: string | null): number {
        const labels = this.renderedGroupLabels;
        if (activeLabel == null || labels.length === 0) {
            return 0;
        }
        if (labels.length === 1) {
            return 0;
        }
        const idx = labels.indexOf(activeLabel);
        if (idx < 0) {
            return 0;
        }
        return idx / (labels.length - 1);
    }

    private updateNavigatorFromScroll() {
        if (!this.isGroupNavigatorEnabled() || this.renderedGroupLabels.length === 0) {
            return;
        }
        const markers = this.buildGroupNavMarkersFromRefs();
        if (markers.length === 0) {
            return;
        }
        const fresh = this.refreshGroupNavMarkerTops(markers);
        const activeGroupNavLabel = this.computeActiveGroupLabelFromMarkers(fresh);
        const groupNavProgress = this.progressForActiveLabel(activeGroupNavLabel);
        if (
            activeGroupNavLabel !== this.state.activeGroupNavLabel ||
            Math.abs(groupNavProgress - this.state.groupNavProgress) > 0.01
        ) {
            this.setState({activeGroupNavLabel, groupNavProgress});
        }
    }

    private measureGroupNavigator() {
        if (!this.isGroupNavigatorEnabled() || this.renderedGroupLabels.length === 0) {
            if (this.state.groupNavMarkers.length > 0 || this.state.activeGroupNavLabel != null) {
                this.setState({
                    groupNavMarkers: [],
                    activeGroupNavLabel: null,
                    groupNavProgress: 0,
                });
            }
            return;
        }

        const measured = this.buildGroupNavMarkersFromRefs();

        if (measured.length === 0) {
            return;
        }

        const activeGroupNavLabel = this.computeActiveGroupLabelFromMarkers(measured);
        const groupNavProgress = this.progressForActiveLabel(activeGroupNavLabel);
        this.setState({groupNavMarkers: measured, activeGroupNavLabel, groupNavProgress});
    }

    private scrollToGroup(label: string) {
        const el = this.groupSectionRefs.get(label);
        if (el == null) {
            return;
        }
        const top = window.scrollY + el.getBoundingClientRect().top - 12;
        window.scrollTo({top, behavior: "smooth"});
        this.setState({
            activeGroupNavLabel: label,
            groupNavProgress: this.progressForActiveLabel(label),
        });
    }

    private renderGroupMarginNavigator(grouped: Array<{label: string; items: TroveItem[]}>) {
        if (!this.isGroupNavigatorEnabled() || grouped.length === 0) {
            return null;
        }
        
        // Compute the maximum width needed to fit the longest label + count without wrapping
        // Estimate: ~5.2px per character at 0.84rem font-size (empirical)
        const maxLabelWidth = Math.max(
            ...grouped.map((group) => {
                const renderedText = `${group.label} (${group.items.length})`;
                return renderedText.length * 5.2 + 12; // +12 for padding/margin buffer
            })
        );
        const navBodyStyle: React.CSSProperties = {
            maxWidth: `min(${maxLabelWidth}px, 300px)`,
        };
        
        return (
            <aside className="group-margin-nav" aria-label="Group navigator">
                <div className="group-margin-nav__shell">
                    <div className="group-margin-nav__rail-column" aria-hidden>
                        <div className="group-margin-nav__rail" />
                        <div
                            className="group-margin-nav__progress"
                            style={{top: `${this.state.groupNavProgress * 100}%`}}
                        />
                    </div>
                    <div ref={this.groupNavBodyRef} className="group-margin-nav__body" style={navBodyStyle}>
                        {grouped.map((group) => {
                            const isActive = this.state.activeGroupNavLabel === group.label;
                            return (
                                <button
                                    key={`group-nav-${group.label}`}
                                    ref={(el) => this.setGroupNavButtonRef(group.label, el)}
                                    type="button"
                                    className={`group-margin-nav__item${isActive ? " is-active" : ""}`}
                                    onClick={() => this.scrollToGroup(group.label)}
                                    title={`Jump to ${group.label}`}
                                    aria-label={`Jump to ${group.label}`}
                                >
                                    <span>{group.label}</span>{" "}
                                    <span className="group-margin-nav__count">({group.items.length})</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </aside>
        );
    }

    /** Count of distinct non-empty 639-3 `lang` codes across langPairs (case-insensitive). */
    /**
     * Collection semantics:
     * - missing/empty `owned` defaults to true (Owned)
     * - explicit `false` (string/boolean) is not owned (Looking For)
     */
    private editionOwnedDefaultTrue(lp: Pick<TroveItemDetails, "owned">): boolean {
        if (lp.owned == null) {
            return true;
        }
        const owned = String(lp.owned).trim();
        return (owned === "" || owned === "true");
    }

    private distinctLangPairCodeCount(lp: TroveItemDetails): number {
        const pairs = lp.langPairs;
        if (!pairs?.length) {
            return 0;
        }
        const codes = new Set<string>();
        for (const p of pairs) {
            if (p.lang != null && String(p.lang).trim() !== "") {
                codes.add(String(p.lang).trim().toLowerCase());
            }
        }
        return codes.size;
    }

    private isMultilingualEdition(troveItem: TroveItem): boolean {
        return this.distinctLangPairCodeCount(troveItem.littlePrinceItem) > 1;
    }

    private effectiveLanguageLabel(troveItem: TroveItem): string {
        const pairs = troveItem.littlePrinceItem.langPairs;
        const maps = this.state.langIsoMaps;
        let firstLangCode: string | null = null;
        if (pairs?.length) {
            for (const pair of pairs) {
                if (pair.lang != null && String(pair.lang).trim() !== "") {
                    const code = String(pair.lang).trim().toLowerCase();
                    if (firstLangCode == null) {
                        firstLangCode = code;
                    }
                    const resolved = maps?.names6393.get(code);
                    if (resolved != null && resolved !== "") {
                        return resolved;
                    }
                }
            }
        }
        return troveItem.littlePrinceItem.language || firstLangCode || "(unknown language)";
    }

    private effectiveLanguageLabelsForItem(troveItem: TroveItem): string[] {
        const pairs = troveItem.littlePrinceItem.langPairs;
        if (pairs?.length) {
            const codes = new Set<string>();
            for (const pair of pairs) {
                if (pair.lang != null && String(pair.lang).trim() !== "") {
                    codes.add(String(pair.lang).trim().toLowerCase());
                }
            }
            if (codes.size > 0) {
                const labels: string[] = [];
                const seen = new Set<string>();
                for (const code of Array.from(codes)) {
                    const resolved = this.state.langIsoMaps?.names6393.get(code);
                    if (resolved != null && resolved !== "" && !seen.has(resolved)) {
                        seen.add(resolved);
                        labels.push(resolved);
                    }
                }
                if (labels.length > 0) {
                    return labels;
                }
                return ["(unknown language)"];
            }
        }
        return [troveItem.littlePrinceItem.language || "(unknown language)"];
    }

    private groupItemsByEffectiveLanguage(items: TroveItem[]): Array<{ label: string; items: TroveItem[] }> {
        const groups = new Map<string, TroveItem[]>();
        for (const item of items) {
            const labels = this.effectiveLanguageLabelsForItem(item);
            for (const label of labels) {
                const existing = groups.get(label);
                if (existing) {
                    existing.push(item);
                } else {
                    groups.set(label, [item]);
                }
            }
        }
        const labels = Array.from(groups.keys()).sort((a, b) =>
            a.localeCompare(b, undefined, {numeric: true, sensitivity: "base"}),
        );
        return labels.map((label) => ({label, items: groups.get(label)!}));
    }

    private groupItemsByYear(items: TroveItem[]): Array<{label: string; items: TroveItem[]}> {
        const groups = new Map<string, TroveItem[]>();
        for (const item of items) {
            const raw = item.littlePrinceItem.year;
            const label =
                raw != null && String(raw).trim() !== "" ? String(raw).trim() : "(year N/A)";
            const existing = groups.get(label);
            if (existing) {
                existing.push(item);
            } else {
                groups.set(label, [item]);
            }
        }
        const labels = Array.from(groups.keys()).sort((a, b) => {
            if (a === "(year N/A)") {
                return 1;
            }
            if (b === "(year N/A)") {
                return -1;
            }
            return a.localeCompare(b, undefined, {numeric: true, sensitivity: "base"});
        });
        return labels.map((label) => ({label, items: groups.get(label)!}));
    }

    private scriptGroupOrDetailLabel(
        littlePrinceItem: TroveItemDetails,
        maps: LangIsoMaps | null,
    ): string {
        const s = littlePrinceItem.scripts;
        if (s != null && s.length > 0) {
            const fromIso = displayForIso15924Scripts(s, maps);
            if (fromIso.trim() !== "") {
                return fromIso;
            }
        }
        const raw = littlePrinceItem.script;
        return raw != null && String(raw).trim() !== "" ? String(raw).trim() : "(script N/A)";
    }

    private scriptGroupLabelsForItem(
        littlePrinceItem: TroveItemDetails,
        maps: LangIsoMaps | null,
    ): string[] {
        const scripts = littlePrinceItem.scripts
            ?.map((s) => String(s ?? "").trim())
            .filter((s) => s !== "") ?? [];
        const labels: string[] = [];
        const seen = new Set<string>();
        const pushLabel = (label: string | null | undefined) => {
            if (label == null) {
                return;
            }
            const trimmed = String(label).trim();
            if (trimmed === "" || seen.has(trimmed)) {
                return;
            }
            seen.add(trimmed);
            labels.push(trimmed);
        };

        // Rule: if there are several `scripts[]` entries, group only by each script code display label.
        if (scripts.length > 1) {
            for (const code of scripts) {
                pushLabel(nameFor15924(code, maps));
            }
        } else {
            // Rule: otherwise group by `script`, plus any `scripts[]` display label if present.
            pushLabel(littlePrinceItem.script);
            if (scripts.length === 1) {
                pushLabel(nameFor15924(scripts[0], maps));
            }
        }

        if (labels.length === 0) {
            return ["(script N/A)"];
        }
        return labels;
    }

    private groupItemsByScript(items: TroveItem[]): Array<{label: string; items: TroveItem[]}> {
        const maps = this.state.langIsoMaps;
        const groups = new Map<string, TroveItem[]>();
        for (const item of items) {
            const labels = this.scriptGroupLabelsForItem(item.littlePrinceItem, maps);
            for (const label of labels) {
                const existing = groups.get(label);
                if (existing) {
                    existing.push(item);
                } else {
                    groups.set(label, [item]);
                }
            }
        }
        const labels = Array.from(groups.keys()).sort((a, b) =>
            a.localeCompare(b, undefined, {numeric: true, sensitivity: "base"}),
        );
        return labels.map((label) => ({label, items: groups.get(label)!}));
    }

    private groupItemsByOwned(items: TroveItem[]): Array<{label: string; items: TroveItem[]}> {
        const ownedGroup: TroveItem[] = [];
        const lookingGroup: TroveItem[] = [];
        for (const item of items) {
            if (this.editionOwnedDefaultTrue(item.littlePrinceItem)) {
                ownedGroup.push(item);
            } else {
                lookingGroup.push(item);
            }
        }
        const out: Array<{label: string; items: TroveItem[]}> = [];
        if (ownedGroup.length > 0) {
            out.push({label: "Owned", items: ownedGroup});
        }
        if (lookingGroup.length > 0) {
            out.push({label: "Looking For", items: lookingGroup});
        }
        return out;
    }

    private groupItemsForView(items: TroveItem[]): Array<{label: string; items: TroveItem[]}> {
        switch (this.state.groupBy) {
            case "none":
                return [{label: "", items}];
            case "language":
                return this.groupItemsByEffectiveLanguage(items);
            case "year":
                return this.groupItemsByYear(items);
            case "script":
                return this.groupItemsByScript(items);
            case "owned":
                return this.groupItemsByOwned(items);
            default:
                return [{label: "", items}];
        }
    }

    private renderGalleryView() {
        const items = this.sortItemsForGallery(this.state.displayedTroveItems);
        this.renderedGroupLabels = [];
        if (this.state.groupBy === "none") {
            if (!SORT_NAV_ENABLED || !this.state.showGroupNavigator) {
                return (
                    <section className="gallery-grid">
                        {items.map((troveItem, index) =>
                            this.renderTroveItem(troveItem, this.stableTroveItemListKey(troveItem, index)),
                        )}
                    </section>
                );
            }
            const sortGroups = this.sortNavGroupsForCurrentView(items);
            if (sortGroups.length <= 1) {
                return (
                    <section className="gallery-grid">
                        {items.map((troveItem, index) =>
                            this.renderTroveItem(troveItem, this.stableTroveItemListKey(troveItem, index)),
                        )}
                    </section>
                );
            }
            this.renderedGroupLabels = sortGroups.map((g) => g.label);
            return (
                <div className="grouped-gallery-layout">
                    <div className="grouped-gallery-content">
                        <section className="gallery-grid">
                            {sortGroups.map((group) =>
                                group.items.map((troveItem, index) => {
                                    const key = `${group.label}::${this.stableTroveItemListKey(troveItem, index)}`;
                                    const rendered = this.renderTroveItem(troveItem, key);
                                    if (index === 0) {
                                        return (
                                            <div
                                                key={key}
                                                ref={(el) => this.setGroupSectionRef(group.label, el)}
                                            >
                                                {rendered}
                                            </div>
                                        );
                                    }
                                    return <React.Fragment key={key}>{rendered}</React.Fragment>;
                                })
                            )}
                        </section>
                    </div>
                    {this.renderGroupMarginNavigator(sortGroups)}
                </div>
            );
        }
        const grouped = this.groupItemsForView(this.state.displayedTroveItems).map((group) => ({
            label: group.label,
            items: this.sortItemsForGallery(group.items),
        }));
        this.renderedGroupLabels = grouped.map((group) => group.label);
        return (
            <div className="grouped-gallery-layout">
                <div className="grouped-gallery-content">
                {grouped.map((group) => (
                    <section
                        key={group.label}
                        style={{marginBottom: "16px"}}
                        ref={(el) => this.setGroupSectionRef(group.label, el)}
                    >
                        <h3 style={{margin: "6px 0 8px 0"}}>{group.label}</h3>
                        <section className="gallery-grid">
                            {group.items.map((troveItem, index) =>
                                this.renderTroveItem(
                                    troveItem,
                                    `${group.label}::${this.stableTroveItemListKey(troveItem, index)}`,
                                ),
                            )}
                        </section>
                    </section>
                ))}
                </div>
                {this.renderGroupMarginNavigator(grouped)}
            </div>
        );
    }

    private renderViewModeToggle() {
        const isGallery = this.state.viewMode === ViewMode.GALLERY;
        const border = "1px solid rgba(0, 0, 0, 0.23)";
        const selectedBg = "rgba(63, 81, 181, 0.12)";
        const btnSx: React.CSSProperties = {
            borderRadius: 0,
            padding: 8,
            minWidth: 44,
        };
        return (
            <div
                role="group"
                aria-label="Layout: gallery or list"
                style={{
                    display: "flex",
                    flexDirection: "row",
                    border,
                    borderRadius: 4,
                    overflow: "hidden",
                    width: "fit-content",
                    flexShrink: 0,
                }}
            >
                <Tooltip
                    key={`gallery-view-tooltip-${this.state.tooltipDismissNonce}`}
                    title={<span style={{fontSize: "0.98rem"}}>Gallery view</span>}
                >
                    <IconButton
                        aria-label="Gallery view"
                        aria-pressed={isGallery}
                        onClick={() => this.setViewMode(ViewMode.GALLERY)}
                        color={isGallery ? "primary" : "default"}
                        size="small"
                        style={{
                            ...btnSx,
                            backgroundColor: isGallery ? selectedBg : undefined,
                        }}
                    >
                        <ViewModule />
                    </IconButton>
                </Tooltip>
                <div style={{width: 1, flexShrink: 0, backgroundColor: "rgba(0, 0, 0, 0.12)"}} />
                <Tooltip
                    key={`list-view-tooltip-${this.state.tooltipDismissNonce}`}
                    title={<span style={{fontSize: "0.98rem"}}>List view</span>}
                >
                    <IconButton
                        aria-label="List view"
                        aria-pressed={!isGallery}
                        onClick={() => this.setViewMode(ViewMode.LIST)}
                        color={!isGallery ? "primary" : "default"}
                        size="small"
                        style={{
                            ...btnSx,
                            backgroundColor: !isGallery ? selectedBg : undefined,
                        }}
                    >
                        <ViewList />
                    </IconButton>
                </Tooltip>
            </div>
        );
    }

    private setFocus(focusState: FocusState | undefined, troveItems?: TroveItem[]) {
        const items = troveItems ?? this.state.troveItems;
        const focusFilteredItems = items.filter(this.troveItemMatchesFocusPredicate(focusState));
        this.setState({
            focusItems: focusFilteredItems,
            FocusItemCount: focusFilteredItems.length,
        });
    }

    private search(searchText: string, focusState: FocusState | undefined) {
        this.setState({
            displayedTroveItems: this.state.troveItems
                .filter(this.troveItemMatchesPredicate(searchText, focusState))
        })
    }

    private troveItemMatchesFocusPredicate(focusState: FocusState | undefined) {

        let pred1 = (_: TroveItem) => {
            return true
        }

        let pred2 = pred1

        // Condition: focus state - all, wanted, owned, duplicates (assuming duplicates only happens for owned)
        switch (focusState) {
            case FocusState.OWNED:
                // console.log("OWNED")
                pred2 = (troveItem) =>
                    pred1(troveItem) && this.editionOwnedDefaultTrue(troveItem.littlePrinceItem);
                break;

            case FocusState.WANTED:
                // console.log("WANTED")
                pred2 = (troveItem) =>
                    pred1(troveItem) && !this.editionOwnedDefaultTrue(troveItem.littlePrinceItem);
                break;

            case FocusState.DUPLICATES:
                // console.log("DUPLICATES")
                pred2 = troveItem => {
                    return pred1(troveItem) && (troveItem.littlePrinceItem.quantity ?? 1) > 1
                }
                break;

            default:
        }
        return pred2;
    }

    private troveItemMatchesPredicate(searchText: string,
                                      focusState: FocusState | undefined) {

        const pred1 = (_: TroveItem) => true

        let pred2 = pred1

        // Condition: focus state - all, wanted, owned, duplicates (assuming duplicates only happens for owned)
        switch (focusState) {
            case FocusState.OWNED:
                // console.log("OWNED")
                pred2 = (troveItem) =>
                    pred1(troveItem) && this.editionOwnedDefaultTrue(troveItem.littlePrinceItem);
                break;

            case FocusState.WANTED:
                // console.log("WANTED")
                pred2 = (troveItem) =>
                    pred1(troveItem) && !this.editionOwnedDefaultTrue(troveItem.littlePrinceItem);
                break;

            case FocusState.DUPLICATES:
                // console.log("DUPLICATES")
                pred2 = troveItem => {
                    return pred1(troveItem)
                        && (troveItem.littlePrinceItem?.quantity ?? 1) > 1
                }
                break;

            default:
        }

        let pred3 = pred2

        const all = true
        // Condition: text search
        if (searchText) {
            const searchTokens = searchText.toLowerCase().split(new RegExp(/\s+/))

            pred3 = (troveItem) => {
                let lpItem = troveItem.littlePrinceItem;
                if (!lpItem) {
                    return false
                }
                let response = false
                if (all) {
                    response = pred2(troveItem)
                        && searchTokens.every(searchToken => {
                            // console.log("SEARCHING FOR " + searchToken)
                            return troveItem.littlePrinceItem.lumpOfText!.includes(searchToken)
                        })
                } else {
                    response = pred2(troveItem)
                        && searchTokens.some(searchToken => {
                            // console.log("SEARCHING FOR " + searchToken)
                            return troveItem.littlePrinceItem.lumpOfText!.includes(searchToken)
                        })
                }

                // console.log(`SEARCH TEXT ${searchText} LANGUAGE ${lpItem.language.toLowerCase()} MATCH? ${response}`)
                return response
            }
        }

        let predFinal = pred3;
        if (this.state.onlyMultilingualEditions) {
            const prev = predFinal;
            predFinal = (troveItem: TroveItem) => prev(troveItem) && this.isMultilingualEdition(troveItem);
        }
        if (this.state.onlyShowSelected) {
            const prev = predFinal;
            predFinal = (troveItem: TroveItem) => prev(troveItem) && this.isSelected(troveItem);
        }

        return predFinal;
    }

    private stableTroveItemListKey(troveItem: TroveItem, indexFallback: number): string {
        const lp = troveItem.littlePrinceItem;
        return (
            troveItem.polyglitStableRowKey ??
            (lp.lpid != null && String(lp.lpid) !== "" ? String(lp.lpid) : null) ??
            (lp.smallImageUrl != null && String(lp.smallImageUrl) !== "" ? String(lp.smallImageUrl) : null) ??
            `${lp.title ?? "item"}-${indexFallback}`
        );
    }

    private renderSelectionToggle(troveItem: TroveItem) {
        const key = this.selectionKey(troveItem);
        const selected = this.state.selectedKeys.indexOf(key) !== -1;
        const title = troveItem.littlePrinceItem.title;
        return (
            <button
                type="button"
                className={`selection-toggle${selected ? " is-selected" : ""}`}
                aria-pressed={selected}
                aria-label={selected ? `Unselect ${title}` : `Select ${title}`}
                title={selected ? "Unselect" : "Select"}
                onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    this.toggleSelection(key);
                }}
            >
                {selected ? <CheckCircle fontSize="small" /> : <RadioButtonUnchecked fontSize="small" />}
            </button>
        );
    }

    /**
     * Corner sash shown only in the Show: All view. "Wanted" (not owned) and
     * "To Trade" (a duplicate) are mutually exclusive for valid data; if an item
     * is somehow both, the data is invalid and we flag it with a "???" sash.
     */
    private renderFocusSash(troveItem: TroveItem) {
        if (this.state.focusState !== FocusState.ALL) {
            return null;
        }
        const lp = troveItem.littlePrinceItem;
        const wanted = !this.editionOwnedDefaultTrue(lp);
        const toTrade = (lp.quantity ?? 1) > 1;
        if (wanted && toTrade) {
            return <span className="wanted-sash conflict-sash" aria-hidden="true">???</span>;
        }
        if (wanted) {
            return <span className="wanted-sash" aria-hidden="true">Wanted</span>;
        }
        if (toTrade) {
            return <span className="wanted-sash trade-sash" aria-hidden="true">To Trade</span>;
        }
        return null;
    }

    private renderTroveItem(troveItem: TroveItem, reactListKey: string) {
        const hoverLocked = this.state.tooltipHoverLockedImageKey === reactListKey;
        return (
            <BigWhiteTooltip
                key={`${reactListKey}::tooltip-${this.state.tooltipDismissNonce}`}
                title={this.troveItemTooltipContents(troveItem)}
                disableHoverListener={!this.state.tooltipsEnabled || this.state.resultsScrollTopButtonPointerNear || hoverLocked}
                disableFocusListener={!this.state.tooltipsEnabled}
                disableTouchListener={!this.state.tooltipsEnabled}
                arrow
                interactive
                placement="right-start"
                enterDelay={this.state.tooltipDelayMs}
                enterNextDelay={this.state.tooltipDelayMs}
                TransitionProps={{timeout: this.tooltipTransitionTimeout()}}
            >
            <div
                className="thumbnail"
                onMouseEnter={() => this.onImageTooltipMouseEnter(reactListKey)}
                onMouseLeave={() => this.onImageTooltipMouseLeave(reactListKey)}
            >
                <div className="selection-overlay-anchor">
                    {this.renderSelectionToggle(troveItem)}
                    <button
                        type="button"
                        className="showcase-lightbox-trigger"
                        onClick={() => this.openLightbox(
                            bustImageUrl(troveItem.littlePrinceItem.largeImageUrl),
                            troveItem.littlePrinceItem.title,
                            this.lightboxLinksForTroveItem(troveItem),
                            troveItem,
                        )}
                        aria-label={`Open large image for ${troveItem.littlePrinceItem.title}`}
                    >
                        <div className="thumb-image-wrap" style={{position: "relative"}}>
                            <img width="150" height={"100%"}
                                 src={bustImageUrl(troveItem.littlePrinceItem.smallImageUrl)}
                                // title={troveItem.littlePrinceItem.title}
                                 alt={troveItem.littlePrinceItem.title}
                            />
                            {this.renderFocusSash(troveItem)}
                        </div>
                    </button>
                </div>
                {this.renderThumbnailCaption(troveItem)}
            </div>
        </BigWhiteTooltip>
        );
    }

    /** One caption line: avoids "English · English" when 639-3 and 639-1 resolve to the same label. Lang tags are omitted (see list column langTag). */
    private formatLangPairCaptionLine(pair: LangPair, maps: LangIsoMaps | null): string {
        const n3 = nameFor6393(pair.lang, maps);
        const n1 = pair.lang2 != null ? nameFor6391(pair.lang2, maps) : null;
        const core = n1 != null && n1 !== n3 ? `${n3} · ${n1}` : n3;
        return core;
    }

    /** Ordered unique caption lines (duplicate pairs or duplicate resolved text shown once). */
    private uniqueLangPairCaptionLines(pairs: LangPair[], maps: LangIsoMaps | null): string[] {
        const seen = new Set<string>();
        const lines: string[] = [];
        for (const p of pairs) {
            const line = this.formatLangPairCaptionLine(p, maps);
            if (seen.has(line)) {
                continue;
            }
            seen.add(line);
            lines.push(line);
        }
        return lines;
    }

    /**
     * Letter runs in `s`, lowercased (for caption word matching). ASCII + Latin-1 supplement +
     * Latin extended-A/B + Cyrillic (no `u` / `\p{}` regex flag so ES5 TS target stays valid).
     */
    private captionLetterTokens(s: string): string[] {
        const m = s
            .toLowerCase()
            .match(/[a-z\u00c0-\u024f\u0400-\u04ff]+/g);
        return m ?? [];
    }

    /**
     * True when every language word (length ≥ 2 letters) appears as a whole word in `title`
     * (case-insensitive), e.g. "The Little Prince in Mongolian" + "Mongolian".
     */
    private titleCaptionIncludesAllLanguageWords(title: string, language: string): boolean {
        const langWords = this.captionLetterTokens(language).filter((w) => w.length >= 2);
        if (langWords.length === 0) {
            return false;
        }
        const titleWords = new Set(this.captionLetterTokens(title));
        return langWords.every((w) => titleWords.has(w));
    }

    /**
     * Gallery when `translation-title` is absent and captions are titles: plain `title` if it
     * already names the language; otherwise *title*, line break, then `language`.
     */
    private renderGalleryNoTranslationTitleCaption(troveItem: TroveItem) {
        const lp = troveItem.littlePrinceItem;
        const title = lp.title ?? "";
        const language = lp.language ?? "";
        if (!this.isPresent(language) || this.titleCaptionIncludesAllLanguageWords(title, language)) {
            return <div className="caption">{title}</div>;
        }
        return (
            <div className="caption">
                <em>{title}</em>
                <br />
                {language}
            </div>
        );
    }

    /**
     * Gallery caption when `translation-title` is set: *title*, optional [transliteration], line break, then
     * (ISO lang lines) and/or (language field) using parentheses; see code for substring / dedupe rules.
     */
    private renderGalleryTranslationTitleCaption(troveItem: TroveItem) {
        const lp = troveItem.littlePrinceItem;
        const maps = this.state.langIsoMaps;
        const pairs = lp.langPairs;
        const langFromPairs =
            pairs?.length && pairs.some((p) => this.isPresent(p.lang))
                ? this.uniqueLangPairCaptionLines(pairs, maps).join("; ")
                : "";
        const hasLang = this.isPresent(langFromPairs);
        const languageField = lp.language ?? "";
        const hasLanguageField = this.isPresent(languageField);
        const title = lp["translation-title"]!;
        const transliterated = lp["translation-title-transliterated"];
        const showTransliterated = this.isPresent(transliterated);

        let parenPart = "";
        let bracketSuffix = "";
        if (hasLang && hasLanguageField) {
            const langTrim = langFromPairs.trim();
            const languageTrim = languageField.trim();
            const langContainedInLanguage =
                langTrim.length > 0 && languageTrim.includes(langTrim);
            if (langContainedInLanguage) {
                bracketSuffix = `(${languageField})`;
            } else {
                parenPart = langFromPairs;
                const sameAsLangDisplay = languageTrim === langTrim;
                if (!sameAsLangDisplay) {
                    bracketSuffix = `(${languageField})`;
                }
            }
        } else if (hasLang) {
            parenPart = langFromPairs;
        } else if (hasLanguageField) {
            parenPart = languageField;
        }

        const showSuffix = parenPart !== "" || bracketSuffix !== "";
        return (
            <div className="caption">
                <em>{title}</em>
                {showTransliterated && <> [{transliterated}]</>}
                {showSuffix && (
                    <>
                        <br />
                        {parenPart !== "" ? `(${parenPart})` : ""}
                        {bracketSuffix !== "" ? (parenPart !== "" ? " " : "") + bracketSuffix : ""}
                    </>
                )}
            </div>
        );
    }

    private renderThumbnailCaption(troveItem: TroveItem) {
        const lp = troveItem.littlePrinceItem;
        if (this.state.viewMode === ViewMode.GALLERY && this.isPresent(lp["translation-title"])) {
            return this.renderGalleryTranslationTitleCaption(troveItem);
        }
        if (this.state.viewMode === ViewMode.GALLERY && this.state.captionMode === CaptionMode.TITLES) {
            return this.renderGalleryNoTranslationTitleCaption(troveItem);
        }
        if (this.state.captionMode === CaptionMode.TITLES) {
            return <div className="caption">{lp.language}</div>;
        }
        const maps = this.state.langIsoMaps;
        const pairs = lp.langPairs;
        const lines = pairs?.length ? this.uniqueLangPairCaptionLines(pairs, maps) : [];
        return (
            <div className="caption" style={{textAlign: "left"}}>
                {lines.length > 0 && (
                    <ul style={{margin: 0, paddingLeft: "1.1em", fontSize: "0.9em"}}>
                        {lines.map((line, idx) => (
                            <li key={idx}>{line}</li>
                        ))}
                    </ul>
                )}
            </div>
        );
    }

    private listViewLangNames6393(troveItem: TroveItem): string {
        const pairs = troveItem.littlePrinceItem.langPairs;
        if (!pairs?.length) {
            return "";
        }
        const maps = this.state.langIsoMaps;
        return Array.from(new Set(pairs.map((p) => nameFor6393(p.lang, maps))))
            .filter((s) => s !== "")
            .join("; ");
    }

    private listViewLangNames6391(troveItem: TroveItem): string {
        const pairs = troveItem.littlePrinceItem.langPairs;
        if (!pairs?.length) {
            return "";
        }
        const maps = this.state.langIsoMaps;
        return Array.from(
            new Set(pairs.map((p) => (p.lang2 != null ? nameFor6391(p.lang2, maps) : ""))),
        )
            .filter((s) => s !== "")
            .join("; ");
    }

    private listViewLangTags(troveItem: TroveItem): string {
        const pairs = troveItem.littlePrinceItem.langPairs;
        if (!pairs?.length) {
            return "";
        }
        return Array.from(
            new Set(pairs.map((p) => (p.langTag != null && p.langTag !== "" ? p.langTag : ""))),
        )
            .filter((s) => s !== "")
            .join("; ");
    }

    private toggleListSort(column: ListSortColumn) {
        this.setState((prev) => {
            if (prev.listSortColumn === column) {
                return {listSortColumn: column, listSortAsc: !prev.listSortAsc};
            }
            return {listSortColumn: column, listSortAsc: true};
        });
    }

    private listSortValue(troveItem: TroveItem, column: ListSortColumn): string {
        const lp = troveItem.littlePrinceItem;
        switch (column) {
            case "thumbnail":
                return lp.smallImageUrl ?? "";
            case "languageString":
                return this.constructLanguage(troveItem) ?? "";
            case "lang6393":
                return this.listViewLangNames6393(troveItem);
            case "lang6391":
                return this.listViewLangNames6391(troveItem);
            case "langTag":
                return this.listViewLangTags(troveItem);
            default: {
                const def = LIST_COLUMN_BY_KEY[column];
                return def?.value ? def.value(lp) : "";
            }
        }
    }

    private compareTroveItemsForList(a: TroveItem, b: TroveItem, column: ListSortColumn, asc: boolean): number {
        const tieTitle = () => {
            const ta = a.littlePrinceItem.title ?? "";
            const tb = b.littlePrinceItem.title ?? "";
            return ta.localeCompare(tb, undefined, {numeric: true, sensitivity: "base"});
        };
        if (column === "year") {
            const na = this.parseYearForSort(a.littlePrinceItem.year);
            const nb = this.parseYearForSort(b.littlePrinceItem.year);
            let cmp = 0;
            if (na != null && nb != null) {
                cmp = na - nb;
            } else if (na == null && nb == null) {
                cmp = 0;
            } else {
                cmp = na == null ? 1 : -1;
            }
            if (cmp === 0) {
                cmp = tieTitle();
            }
            return asc ? cmp : -cmp;
        }
        if (column === "dateAdded") {
            const da = this.parseDateAddedMs(a.littlePrinceItem["date-added"]);
            const db = this.parseDateAddedMs(b.littlePrinceItem["date-added"]);
            // Missing dates always sort to the end, regardless of sort direction.
            if (da == null || db == null) {
                if (da == null && db == null) return tieTitle();
                return da == null ? 1 : -1;
            }
            let cmp = da - db;
            if (cmp === 0) {
                cmp = tieTitle();
            }
            return asc ? cmp : -cmp;
        }
        const va = String(this.listSortValue(a, column) ?? "");
        const vb = String(this.listSortValue(b, column) ?? "");
        let cmp = va.localeCompare(vb, undefined, {numeric: true, sensitivity: "base"});
        if (cmp === 0) {
            cmp = tieTitle();
        }
        return asc ? cmp : -cmp;
    }

    private listViewSortedItems(): TroveItem[] {
        const items = this.state.displayedTroveItems;
        const col = this.state.listSortColumn;
        if (col == null) {
            return items;
        }
        const asc = this.state.listSortAsc;
        return items.slice().sort((a, b) => this.compareTroveItemsForList(a, b, col, asc));
    }

    private renderListSortHeader(thStyle: React.CSSProperties, column: ListSortColumn, label: string) {
        const active = this.state.listSortColumn === column;
        const arrow = active ? (this.state.listSortAsc ? " ▲" : " ▼") : "";
        return (
            <th
                style={{...thStyle, cursor: "pointer", userSelect: "none"}}
                onClick={() => this.toggleListSort(column)}
                scope="col"
                aria-sort={active ? (this.state.listSortAsc ? "ascending" : "descending") : undefined}
            >
                {label}
                {arrow}
            </th>
        );
    }

    /** Renders one list-view <td> for the given column. */
    private renderListCell(
        troveItem: TroveItem,
        column: ListSortColumn,
        cellStyle: React.CSSProperties,
        rowKey: string,
        hoverLocked: boolean,
    ): React.ReactNode {
        const lp = troveItem.littlePrinceItem;
        switch (column) {
            case "thumbnail":
                return (
                    <td key={column} style={cellStyle}>
                        <BigWhiteTooltip
                            key={`${rowKey}::tooltip-${this.state.tooltipDismissNonce}`}
                            title={this.troveItemTooltipContents(troveItem)}
                            disableHoverListener={
                                !this.state.tooltipsEnabled ||
                                this.state.resultsScrollTopButtonPointerNear ||
                                hoverLocked
                            }
                            disableFocusListener={!this.state.tooltipsEnabled}
                            disableTouchListener={!this.state.tooltipsEnabled}
                            arrow
                            interactive
                            placement="right-start"
                            enterDelay={this.state.tooltipDelayMs}
                            enterNextDelay={this.state.tooltipDelayMs}
                            TransitionProps={{timeout: this.tooltipTransitionTimeout()}}
                        >
                            <div className="selection-overlay-anchor">
                                {this.renderSelectionToggle(troveItem)}
                                <button
                                    type="button"
                                    className="showcase-lightbox-trigger"
                                    onClick={() => this.openLightbox(
                                        bustImageUrl(lp.largeImageUrl),
                                        lp.title,
                                        this.lightboxLinksForTroveItem(troveItem),
                                        troveItem,
                                    )}
                                    aria-label={`Open large image for ${lp.title}`}
                                    onMouseEnter={() => this.onImageTooltipMouseEnter(rowKey)}
                                    onMouseLeave={() => this.onImageTooltipMouseLeave(rowKey)}
                                >
                                    <img
                                        width="80"
                                        height="100%"
                                        src={bustImageUrl(lp.smallImageUrl)}
                                        alt={lp.title}
                                        style={{display: "block"}}
                                    />
                                </button>
                            </div>
                        </BigWhiteTooltip>
                    </td>
                );
            case "languageString":
                return <td key={column} style={cellStyle}>{this.constructLanguage(troveItem)}</td>;
            case "lang6393":
                return <td key={column} style={cellStyle}>{this.listViewLangNames6393(troveItem)}</td>;
            case "lang6391":
                return <td key={column} style={cellStyle}>{this.listViewLangNames6391(troveItem)}</td>;
            case "langTag": {
                const langTagsText = this.listViewLangTags(troveItem);
                return (
                    <td key={column} style={cellStyle}>
                        {langTagsText.trim() !== "" ? (
                            <code style={{fontSize: "0.9em", whiteSpace: "pre-wrap"}}>{langTagsText}</code>
                        ) : null}
                    </td>
                );
            }
            default: {
                const def = LIST_COLUMN_BY_KEY[column];
                return <td key={column} style={cellStyle}>{def?.value ? def.value(lp) : ""}</td>;
            }
        }
    }

    private renderListView() {
        const tableStyle: React.CSSProperties = {
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "0.9em",
        };
        const cellStyle: React.CSSProperties = {
            border: "1px solid #ccc",
            padding: "6px 8px",
            verticalAlign: "top",
        };
        const thStyle: React.CSSProperties = {
            ...cellStyle,
            backgroundColor: "#f5f5f5",
            textAlign: "left",
            color: "#000",
        };
        const grouped = this.groupItemsForView(this.listViewSortedItems());
        const visibleCols = LIST_COLUMNS.filter((c) => this.state.visibleListColumns.indexOf(c.key) !== -1);
        const listColumnCount = visibleCols.length;
        return (
            <div style={{overflowX: "auto", width: "100%"}}>
                <table style={tableStyle}>
                    <thead>
                        <tr>
                            {visibleCols.map((col) => this.renderListSortHeader(thStyle, col.key, col.label))}
                        </tr>
                    </thead>
                    <tbody>
                        {grouped.map((group) => (
                            <React.Fragment key={group.label || "ungrouped"}>
                                {this.state.groupBy !== "none" && (
                                    <tr>
                                        <td
                                            style={{...thStyle, fontWeight: 700, backgroundColor: "#efefef"}}
                                            colSpan={listColumnCount}
                                        >
                                            {group.label}
                                        </td>
                                    </tr>
                                )}
                                {group.items.map((troveItem, index) => {
                                    const lp = troveItem.littlePrinceItem;
                                    const rowKey =
                                        troveItem.polyglitStableRowKey ??
                                        `${lp.lpid ?? "noid"}-${lp.smallImageUrl}-${lp.title}-${index}`;
                                    const hoverLocked = this.state.tooltipHoverLockedImageKey === rowKey;
                                    return (
                                        <tr key={rowKey}>
                                            {visibleCols.map((col) =>
                                                this.renderListCell(troveItem, col.key, cellStyle, rowKey, hoverLocked),
                                            )}
                                        </tr>
                                    );
                                })}
                            </React.Fragment>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    }

    /** ISO / tag lines for each lang pair; one bullet per pair (shown under the Language row). */
    private renderLangPairTooltipBlocks(item: TroveItemDetails): React.ReactNode {
        const pairs = item.langPairs;
        if (!pairs?.length) {
            return null;
        }
        const maps = this.state.langIsoMaps;
        return (
            <ul
                style={{
                    margin: "8px 0 0 0",
                    paddingLeft: "1.35em",
                    listStylePosition: "outside",
                }}
            >
                {pairs.map((pair, idx) => (
                    <li key={idx} style={{marginTop: idx > 0 ? 10 : 0}}>
                        <div style={{paddingLeft: "0.35em"}}>
                            <div>
                                <strong>ISO 639-3</strong> ({pair.lang}): {nameFor6393(pair.lang, maps)}
                            </div>
                            {pair.lang2 != null && pair.lang2 !== "" && (
                                <div style={{marginTop: 4}}>
                                    <strong>ISO 639-1</strong> ({pair.lang2}): {nameFor6391(pair.lang2, maps)}
                                </div>
                            )}
                            {this.isPresent(pair.langTag) && (
                                <div style={{marginTop: 4}}>
                                    <strong>Language tag</strong>: {pair.langTag}
                                </div>
                            )}
                        </div>
                    </li>
                ))}
            </ul>
        );
    }

    private troveItemTooltipContents(troveItem: TroveItem) {

        let fieldsInOrder: string[] = [
            "wanted-message",
            "trade-message",
            "translation-title",
            "translation-title-transliterated",
            'language',
            "script",
            'translator',
            'illustrator',
            'narrator',
            'isbn13',
            'format',
            'year',
            'publisher',
            'publication-country',
            'publication-location',
            'acquisition-blurb',
            "tags",
            "comments",
            "lumpOfText"
        ]

        const rows = this.troveItemDetailRowsForTooltip(troveItem, fieldsInOrder);

        return <Grid container direction={"row"} spacing={2}>
            <Grid item container direction={"column"} justify={"center"}>
                {
                    <Grid item>
                        {this.renderPrimaryImageLink(troveItem)}
                    </Grid>
                }
                {
                    troveItem.littlePrinceItem.files?.map((filename, idx) => {
                        return <Grid item key={idx}>
                            {this.renderDocumentLink(filename, troveItem)}
                        </Grid>
                    })
                }
                {troveItem.littlePrinceItem.lpid &&
                    <Grid item>
                        {this.renderDocumentLinkForType("Little Prince Foundation link", lpfoundIcon, this.lpFoundationUrl(troveItem.littlePrinceItem.lpid))}
                    </Grid>
                }
                {troveItem.littlePrinceItem.tintenfassId &&
                    <Grid item>
                        {this.renderDocumentLinkForType("Edition Tintenfaß link", tintenfassIcon, `https://editiontintenfass.de/en/catalog/${troveItem.littlePrinceItem.tintenfassId}`)}
                    </Grid>
                }
            </Grid>
            <Grid item>
                {this.renderTroveItemTooltipTextDetails(troveItem, rows)}
            </Grid>
        </Grid>
    }

    private troveItemDetailRowsForTooltip(troveItem: TroveItem, fieldsInOrder: string[]) {
        const createRow = (field: string | null, value: any) => ({field, value});

        return fieldsInOrder.map(field => {
            switch (field) {
                case 'language': {
                    const languageLine = this.constructLanguage(troveItem);
                    return createRow("Language", languageLine);
                }
                case 'translation-title':
                    return createRow("Title in translation", troveItem.littlePrinceItem["translation-title"])
                case "translation-title-transliterated":
                    return createRow(
                        "Title transliterated",
                        troveItem.littlePrinceItem["translation-title-transliterated"],
                    );
                case "script": {
                    const maps = this.state.langIsoMaps;
                    const lp = troveItem.littlePrinceItem;
                    const v = this.scriptGroupOrDetailLabel(lp, maps);
                    return v === "(script N/A)" ? null : createRow("Script", v);
                }
                case 'translator':
                    return createRow("Translated by", troveItem.littlePrinceItem.translator)
                case 'illustrator':
                    return createRow("Illustrated by", troveItem.littlePrinceItem.illustrator)
                case 'narrator':
                    return createRow("Narrated by", troveItem.littlePrinceItem.narrator)
                case 'isbn13':
                    return createRow("ISBN-13", troveItem.littlePrinceItem.isbn13)
                case 'isbn10':
                    return createRow("ISBN-10", troveItem.littlePrinceItem.isbn10)
                case 'asin':
                    return createRow("ASIN", troveItem.littlePrinceItem.asin)
                case 'format':
                    return createRow("Format", troveItem.littlePrinceItem.format)
                case 'publisher':
                    return createRow("Published", this.constructPublicationBlurb(troveItem.littlePrinceItem))
                case 'year':
                    return createRow("Publication year", troveItem.littlePrinceItem.year)
                case 'tags':
                    return createRow("Tags", this.constructTagsBlurb(troveItem.littlePrinceItem.tags))
                case 'acquisition-blurb':
                    return createRow(
                        this.editionOwnedDefaultTrue(troveItem.littlePrinceItem) ? "Acquired" : "Added",
                        this.constructAquisitionBlurb(troveItem.littlePrinceItem),
                    )
                case 'comments':
                    return createRow(null, troveItem.littlePrinceItem.comments)
                case 'wanted-message':
                    return createRow("Note!", this.constructWantedMessage(troveItem.littlePrinceItem))
                case 'trade-message':
                    return createRow("Note!", this.constructTradeMessage(troveItem.littlePrinceItem))
                case "lumpOfText":
                    return null;
                default:
                    return null;
            }
        }).filter(e => e != null && this.isPresent(e.value));
    }

    private troveItemDetailRows(troveItem: TroveItem, fieldsInOrder: string[]) {
        const createRow = (field: string | null, value: any) => ({field, value});

        return fieldsInOrder.map(field => {
            switch (field) {
                case 'language': {
                    const languageLine = this.constructLanguage(troveItem);
                    const pairBlock = this.renderLangPairTooltipBlocks(troveItem.littlePrinceItem);
                    return createRow(
                        "Language",
                        pairBlock != null ? (
                            <>
                                {languageLine}
                                {pairBlock}
                            </>
                        ) : (
                            languageLine
                        ),
                    );
                }
                case 'translation-title':
                    return createRow("Title in translation", troveItem.littlePrinceItem["translation-title"])
                case "translation-title-transliterated":
                    return createRow(
                        "Title transliterated",
                        troveItem.littlePrinceItem["translation-title-transliterated"],
                    );
                case "script": {
                    const maps = this.state.langIsoMaps;
                    const lp = troveItem.littlePrinceItem;
                    const v = this.scriptGroupOrDetailLabel(lp, maps);
                    return v === "(script N/A)" ? null : createRow("Script", v);
                }
                case 'translator':
                    return createRow("Translated by", troveItem.littlePrinceItem.translator)
                case 'illustrator':
                    return createRow("Illustrated by", troveItem.littlePrinceItem.illustrator)
                case 'narrator':
                    return createRow("Narrated by", troveItem.littlePrinceItem.narrator)
                case 'isbn13':
                    return createRow("ISBN-13", troveItem.littlePrinceItem.isbn13)
                case 'isbn10':
                    return createRow("ISBN-10", troveItem.littlePrinceItem.isbn10)
                case 'asin':
                    return createRow("ASIN", troveItem.littlePrinceItem.asin)
                case 'format':
                    return createRow("Format", troveItem.littlePrinceItem.format)
                case 'publisher':
                    return createRow("Published", this.constructPublicationBlurb(troveItem.littlePrinceItem))
                case 'year':
                    return createRow("Publication year", troveItem.littlePrinceItem.year)
                case 'tags':
                    return createRow("Tags", this.constructTagsBlurb(troveItem.littlePrinceItem.tags))
                case 'acquisition-blurb':
                    return createRow(
                        this.editionOwnedDefaultTrue(troveItem.littlePrinceItem) ? "Acquired" : "Added",
                        this.constructAquisitionBlurb(troveItem.littlePrinceItem),
                    )
                case 'comments':
                    return createRow(null, troveItem.littlePrinceItem.comments)
                case 'wanted-message':
                    return createRow("Note!", this.constructWantedMessage(troveItem.littlePrinceItem))
                case 'trade-message':
                    return createRow("Note!", this.constructTradeMessage(troveItem.littlePrinceItem))
                case "lumpOfText":
                    return null;
                default:
                    return null;
            }
        }).filter(e => e != null && this.isPresent(e.value));
    }

    private linkifyText(text: string): React.ReactNode {
        const parts = text.split(/(https?:\/\/[^\s<>"]+)/);
        if (parts.length === 1) return text;
        return parts.map((part, i) =>
            i % 2 === 1
                ? <a key={i} href={part} target="_blank" rel="noopener noreferrer">{part}</a>
                : part
        );
    }

    private linkifyValue(value: React.ReactNode): React.ReactNode {
        return typeof value === 'string' ? this.linkifyText(value) : value;
    }

    private renderTroveItemTooltipTextDetails(troveItem: TroveItem, rows = this.troveItemDetailRowsForTooltip(troveItem, [
        "wanted-message",
        "trade-message",
        "translation-title",
        "translation-title-transliterated",
        'language',
        "script",
        'translator',
        'illustrator',
        'narrator',
        'isbn13',
        'format',
        'year',
        'publisher',
        'publication-country',
        'publication-location',
        'acquisition-blurb',
        "tags",
        "comments",
        "lumpOfText",
    ])) {
        return <div>
            <strong><i>{troveItem.littlePrinceItem.title}</i></strong>
            <p />
            {
            rows.map((row, rowIdx) => {
                    if (row?.field != null) return <span key={rowIdx}>
                        <strong>{row?.field}:</strong> {this.linkifyValue(row?.value)}<p/></span>
                    if (Array.isArray(row?.value)) {
                        return row?.value.map((word, idx) => {
                            return <span key={`${rowIdx}-${idx}`}>{this.linkifyValue(word)}<p/></span>;
                        });
                    }
                    return <span key={rowIdx}>{this.linkifyValue(row?.value)}</span>
                }
            )}
        </div>
    }

    private renderTroveItemTextDetails(troveItem: TroveItem, rows = this.troveItemDetailRows(troveItem, [
        "wanted-message",
        "trade-message",
        "translation-title",
        "translation-title-transliterated",
        'language',
        "script",
        'translator',
        'illustrator',
        'narrator',
        'isbn13',
        'format',
        'year',
        'publisher',
        'publication-country',
        'publication-location',
        'acquisition-blurb',
        "tags",
        "comments",
        "lumpOfText",
    ])) {
        return <div>
            <strong><i>{troveItem.littlePrinceItem.title}</i></strong>
            <p />
            {
            rows.map((row, rowIdx) => {
                    if (row?.field != null) return <span key={rowIdx}>
                        <strong>{row?.field}:</strong> {this.linkifyValue(row?.value)}<p/></span>
                    if (Array.isArray(row?.value)) {
                        return row?.value.map((word, idx) => {
                            return <span key={`${rowIdx}-${idx}`}>{this.linkifyValue(word)}<p/></span>;
                        });
                    }
                    return <span key={rowIdx}>{this.linkifyValue(row?.value)}</span>
                }
            )}
        </div>
    }

    private lightboxLinksForTroveItem(troveItem: TroveItem): LightboxLink[] {
        const links: LightboxLink[] = [];

        troveItem.littlePrinceItem.files?.forEach((filename) => {
            const [fileType] = this.iconFor(filename);
            links.push({
                label: fileType === "cover image" ? "Additional image" : fileType,
                url: filename,
                opensInLightbox: fileType === "cover image",
            });
        });

        if (troveItem.littlePrinceItem.lpid) {
            links.push({
                label: "Little Prince Foundation link",
                url: this.lpFoundationUrl(troveItem.littlePrinceItem.lpid),
            });
        }

        if (troveItem.littlePrinceItem.tintenfassId) {
            links.push({
                label: "Edition Tintenfaß link",
                url: `https://editiontintenfass.de/en/catalog/${troveItem.littlePrinceItem.tintenfassId}`,
            });
        }

        return links;
    }

    private renderPrimaryImageLink(troveItem: TroveItem) {
        return <button
            type="button"
            className="showcase-lightbox-trigger"
            onClick={() => this.openLightbox(
                bustImageUrl(troveItem.littlePrinceItem.largeImageUrl),
                troveItem.littlePrinceItem.title,
                this.lightboxLinksForTroveItem(troveItem),
                troveItem,
            )}
            aria-label={`Open large image for ${troveItem.littlePrinceItem.title}`}
        >
            <SmallTooltip
                key={`cover-image-${troveItem.littlePrinceItem.largeImageUrl}-tooltip-${this.state.tooltipDismissNonce}`}
                title="Open large image"
                placement="left-end"
                disableHoverListener={!this.state.tooltipsEnabled}
                disableFocusListener={!this.state.tooltipsEnabled}
                disableTouchListener={!this.state.tooltipsEnabled}
            >
                <img style={{padding: 0, margin: 0, border: 0, boxShadow: "0", filter: "grayscale(50%)"}}
                     src={coverIcon}
                     width={"32px"} height={"32px"}
                     alt="Open large image"
                />
            </SmallTooltip>
        </button>
    }

    private extractLpId(lpIdWithPP: string) {
        return lpIdWithPP.replace(/PP-/, '');
    }

    /**
     * URL to the matching page on the Petit Prince Collection site. "SP-" ids are
     * "books around The Little Prince" and live under show_livre_autour.php; all
     * others use show_livre.php.
     */
    private lpFoundationUrl(lpid: string): string {
        if (/^SP/i.test(lpid)) {
            const id = lpid.replace(/^SP-?/i, '');
            return `https://www.petit-prince-collection.com/lang/show_livre_autour.php?lang=en&id=${id}`;
        }
        return `https://www.petit-prince-collection.com/lang/show_livre.php?lang=en&id=${this.extractLpId(lpid)}`;
    }

    private isPresent(value: any): boolean {
        return !(value === null || value === undefined || value === '');
    }

    private constructLanguage(troveItem: TroveItem) {
        let language = troveItem.littlePrinceItem.language;
        let spokenIn = troveItem.littlePrinceItem['language-spoken-in'];
        if (spokenIn != null) {
            return `${language} (spoken in ${spokenIn})`
        }
        return language;
    }

    private renderDocumentLinkForType(fileType: string, icon: string, file: string) {
        return <a href={file}
                  target="_blank"
                  rel="noreferrer">
            <SmallTooltip
                key={`${fileType}-${file}-tooltip-${this.state.tooltipDismissNonce}`}
                title={`Open ${fileType} in new tab`}
                placement="left-end"
                disableHoverListener={!this.state.tooltipsEnabled}
                disableFocusListener={!this.state.tooltipsEnabled}
                disableTouchListener={!this.state.tooltipsEnabled}
            >
                <img style={{'padding': 0, 'margin': 0, 'border': 0, 'boxShadow': '0', 'filter': "grayscale(50%)"}}
                     src={icon}
                     width={"32px"} height={"32px"}
                     alt="Open"
                />
            </SmallTooltip>
        </a>
    }

    private renderDocumentLink(file: string, troveItem?: TroveItem) {
        let [fileType, icon] = this.iconFor(file)
        if (fileType === "cover image") {
            return <button
                type="button"
                className="showcase-lightbox-trigger"
                onClick={() => this.openLightbox(
                    bustImageUrl(file),
                    "Large image",
                    troveItem != null ? this.lightboxLinksForTroveItem(troveItem) : [],
                    troveItem ?? null,
                )}
                aria-label="Open large image"
            >
                <SmallTooltip
                    key={`${fileType}-${file}-tooltip-${this.state.tooltipDismissNonce}`}
                    title="Open large image"
                    placement="left-end"
                    disableHoverListener={!this.state.tooltipsEnabled}
                    disableFocusListener={!this.state.tooltipsEnabled}
                    disableTouchListener={!this.state.tooltipsEnabled}
                >
                    <img style={{padding: 0, margin: 0, border: 0, boxShadow: "0", filter: "grayscale(50%)"}}
                         src={icon}
                         width={"32px"} height={"32px"}
                         alt="Open large image"
                    />
                </SmallTooltip>
            </button>
        }
        return this.renderDocumentLinkForType(fileType, icon, file)
    }

    private constructPublicationBlurb(item: TroveItemDetails) {
        let publisher = item.publisher
        let publicationLocation = item['publication-location']
        let publicationCountry = item['publication-country']
        let publisherSeries = item['publisher-series']
        if (this.isPresent(publisherSeries)) {
            publisherSeries = ` as part of '${publisherSeries}'`
        } else {
            publisherSeries = ''
        }
        if (!(this.isPresent(publisher) || this.isPresent(publicationLocation) || this.isPresent(publicationCountry))) {
            return null
        }

        if (!this.isPresent(publisher) && !this.isPresent(publicationLocation)) {
            return `in ${publicationCountry}${publisherSeries}`
        }
        if (!this.isPresent(publisher) && !this.isPresent(publicationCountry)) {
            return `in ${publicationLocation}${publisherSeries}`
        }
        if (!this.isPresent(publicationLocation) && !this.isPresent(publicationCountry)) {
            return `by ${publisher}${publisherSeries}`
        }

        if (!this.isPresent(publisher)) {
            return `in ${publicationLocation}, ${publicationCountry}${publisherSeries}`
        }
        if (!this.isPresent(publicationLocation)) {
            return `by ${publisher} in ${publicationCountry}${publisherSeries}`
        }
        if (!this.isPresent(publicationCountry)) {
            return `by ${publisher} in ${publicationLocation}${publisherSeries}`
        }

        return `by ${publisher} in ${publicationLocation}, ${publicationCountry}${publisherSeries}`
    }

// TODO make URLs into links, and format dates
    private constructAquisitionBlurb(item: TroveItemDetails) {
        let acquiredFrom = item["acquired-from"]
        let dateAdded = item["date-added"]
        if (!(this.isPresent(acquiredFrom) || this.isPresent(dateAdded))) {
            return null
        }
        if (this.isPresent(acquiredFrom) && this.isPresent(dateAdded)) {
            return `from ${acquiredFrom} on ${dateAdded}`
        }
        if (this.isPresent(acquiredFrom)) {
            return `from ${acquiredFrom}`
        }
        if (this.isPresent(dateAdded)) {
            return `on ${dateAdded}`
        }
        return null;
    }

    private constructTagsBlurb(items: string[] | undefined): string | null {
        if (!this.isPresent(items)) {
            return null
        }
        return items!!.join(", ")
    }

    private constructWantedMessage(littlePrinceItem: {
        owned?: string
    }): string | null {
        if (this.editionOwnedDefaultTrue(littlePrinceItem)) {
            return null;
        }
        return "I am looking for this book! If you want to trade or just want to help me find it, please get in touch: carl@dragnon.com";
    }

    private constructTradeMessage(littlePrinceItem: {
        quantity?: number
    }): string | null | undefined {
        // @ts-ignore
        if (this.isPresent(littlePrinceItem.quantity) && littlePrinceItem.quantity > 1) {
            return "I can trade or sell this book. Interested? Please get in touch: carl@dragnon.com"
        }
        return null
    }

    private iconFor(filename: string) {
        filename = filename.toLowerCase();
        if (filename.endsWith(".png") || filename.endsWith(".gif") || filename.endsWith(".jpg") || filename.endsWith(".jpeg") || filename.endsWith(".webp")) {
            return ["cover image", coverIcon]
        }
        if (filename.endsWith(".pdf")) {
            return ["PDF", pdfIcon]
        }
        if (filename.endsWith(".doc") || filename.endsWith(".docx")) {
            return ["document", documentIcon]
        }
        if (filename.endsWith(".mp3")) {
            return ["audio file", audibookIcon]
        }
        return ["file", popoutFlat]
    }

    private searchableText(item: TroveItem, maps: LangIsoMaps | null) {
        let lpItem = item.littlePrinceItem;
        const scriptsBlurb = displayForIso15924Scripts(lpItem.scripts, maps);

        return "" +
`
${lpItem.author}
${lpItem["acquired-from"]}
${lpItem["comments"]?.join(" || ")} 
${lpItem.format}
${lpItem.illustrator}
${this.canonicalIsbn(lpItem.isbn10)}
${this.canonicalIsbn(lpItem.isbn13)}
${lpItem.language}
${lpItem["language-spoken-in"]}
${lpItem.lpid}
${lpItem.narrator}
${lpItem.publisher}
${lpItem.script}
${lpItem.scripts?.join(" ")}
${scriptsBlurb}
${lpItem["search-words"]}
${lpItem["script-family"]}
${lpItem["tags"]?.join(" || ")}
${lpItem.tintenfassId}
${lpItem.title}
${lpItem["translation-title"]}
${lpItem["translation-title-transliterated"]}
${lpItem.translator}
${lpItem.year}
`
// Problematic because of precision:
// ${lpItem["publication-location"]}
// ${lpItem["publication-country"]}

        .toLowerCase();
    }

    private canonicalIsbn(dirty: string | undefined) {
        if (!dirty) return dirty;
        return dirty.replace(/[^\d]/g, '');
    }
}

export default Showcase;
