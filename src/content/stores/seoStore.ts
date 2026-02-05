import { create } from 'zustand';

type SeoView = 'grid' | 'meta' | 'links' | 'headers' | 'html';

interface MetaData {
  charset: string | null;
  title: string | null;
  description: string | null;
  keywords: string | null;
  htmlLang: string | null;
  serpUrl: string | null;
  canonical: string | null;
  robots: string | null;
  viewport: string | null;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImage: string | null;
  twitterCard: string | null;
  twitterTitle: string | null;
  twitterDescription: string | null;
  twitterImage: string | null;
  twitterSite: string | null;
  twitterCreator: string | null;
  twitterUrl: string | null;
  twitterDomain: string | null;
}

type LinkCategory = 'internal' | 'external' | 'nofollow';

interface LinkInfo {
  href: string;
  text: string;
  category: LinkCategory;
  isNoFollow: boolean;
  statusCode: number | null;
}

type LinksFilter = 'all' | 'internal' | 'external' | 'nofollow';

interface HeaderInfo {
  level: number;
  text: string;
}

type HeaderWarningType = 'no-h1' | 'multiple-h1' | 'skipped-level';

interface HeaderWarning {
  type: HeaderWarningType;
  message: string;
}

interface SeoState {
  modalOpen: boolean;
  activeView: SeoView;
  metaData: MetaData;
  links: LinkInfo[];
  linksFilter: LinksFilter;
  linksChecking: boolean;
  headers: HeaderInfo[];
  headerWarnings: HeaderWarning[];

  openModal: () => void;
  closeModal: () => void;
  setActiveView: (view: SeoView) => void;
  setMetaData: (data: MetaData) => void;
  setLinks: (links: LinkInfo[]) => void;
  setLinksFilter: (filter: LinksFilter) => void;
  setLinksChecking: (checking: boolean) => void;
  updateLinkStatus: (href: string, statusCode: number) => void;
  setHeaders: (headers: HeaderInfo[]) => void;
  setHeaderWarnings: (warnings: HeaderWarning[]) => void;
}

const emptyMetaData: MetaData = {
  charset: null,
  title: null,
  description: null,
  keywords: null,
  htmlLang: null,
  serpUrl: null,
  canonical: null,
  robots: null,
  viewport: null,
  ogTitle: null,
  ogDescription: null,
  ogImage: null,
  twitterCard: null,
  twitterTitle: null,
  twitterDescription: null,
  twitterImage: null,
  twitterSite: null,
  twitterCreator: null,
  twitterUrl: null,
  twitterDomain: null,
};

export type { MetaData, SeoView, LinkInfo, LinkCategory, LinksFilter, HeaderInfo, HeaderWarning, HeaderWarningType };

export const useSeoStore = create<SeoState>((set) => ({
  modalOpen: false,
  activeView: 'grid',
  metaData: { ...emptyMetaData },
  links: [],
  linksFilter: 'all',
  linksChecking: false,
  headers: [],
  headerWarnings: [],

  openModal: () => set({ modalOpen: true, activeView: 'grid' }),
  closeModal: () => set({
    modalOpen: false,
    activeView: 'grid',
    metaData: { ...emptyMetaData },
    links: [],
    linksFilter: 'all',
    linksChecking: false,
    headers: [],
    headerWarnings: [],
  }),
  setActiveView: (view) => set({ activeView: view }),
  setMetaData: (data) => set({ metaData: data }),
  setLinks: (links) => set({ links }),
  setLinksFilter: (filter) => set({ linksFilter: filter }),
  setLinksChecking: (checking) => set({ linksChecking: checking }),
  updateLinkStatus: (href, statusCode) => set((state) => ({
    links: state.links.map((l) =>
      l.href === href ? { ...l, statusCode } : l
    ),
  })),
  setHeaders: (headers) => set({ headers }),
  setHeaderWarnings: (warnings) => set({ headerWarnings: warnings }),
}));
