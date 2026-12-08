import React from 'react';

export interface IconProps {
  className?: string;
}

const base = (className = 'h-4 w-4') => ({
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'square' as const,
  strokeLinejoin: 'miter' as const,
  className,
  'aria-hidden': true as const,
});

export const AdjustIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="4" y1="6" x2="20" y2="6" />
    <rect x="7" y="4" width="4" height="4" fill="currentColor" stroke="none" />
    <line x1="4" y1="12" x2="20" y2="12" />
    <rect x="13" y="10" width="4" height="4" fill="currentColor" stroke="none" />
    <line x1="4" y1="18" x2="20" y2="18" />
    <rect x="9" y="16" width="4" height="4" fill="currentColor" stroke="none" />
  </svg>
);

export const CurvesIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="3" y="3" width="18" height="18" />
    <line x1="3" y1="21" x2="21" y2="3" strokeDasharray="2 3" opacity="0.45" />
    <path d="M3 20C9 20 10 8 21 4" />
    <circle cx="11.5" cy="12" r="1.75" fill="currentColor" />
  </svg>
);

export const FiltersIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <circle cx="9.5" cy="10" r="5.5" />
    <circle cx="14.5" cy="14" r="5.5" />
  </svg>
);

export const CropIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M6 2v16h16" />
    <path d="M2 6h16v16" />
  </svg>
);

export const DrawIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M16.5 3.5l4 4L9 19l-5 1.5L5.5 15.5 16.5 3.5z" />
    <line x1="13.5" y1="6.5" x2="17.5" y2="10.5" />
  </svg>
);

export const TextIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M4 6V4h16v2" />
    <line x1="12" y1="4" x2="12" y2="20" />
    <line x1="9" y1="20" x2="15" y2="20" />
  </svg>
);

export const ShapesIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="3.5" y="3.5" width="10" height="10" />
    <circle cx="15" cy="15" r="5.5" />
  </svg>
);

export const MaskIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="3" y="3" width="18" height="18" />
    <circle cx="12" cy="12" r="4.5" />
    <line x1="3" y1="3" x2="8.8" y2="8.8" />
    <line x1="15.2" y1="15.2" x2="21" y2="21" />
  </svg>
);

export const EraserIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M14.5 4.5l5 5-9.5 9.5H5l-2-2 11.5-12.5z" />
    <line x1="10" y1="19" x2="21" y2="19" />
  </svg>
);

export const CollageIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="3" y="3" width="18" height="18" />
    <line x1="11" y1="3" x2="11" y2="21" />
    <line x1="11" y1="12" x2="21" y2="12" />
  </svg>
);

export const LayersIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <polygon points="12 3 21 8 12 13 3 8 12 3" />
    <polyline points="3 12.5 12 17.5 21 12.5" />
    <polyline points="3 16.5 12 21.5 21 16.5" />
  </svg>
);

export const ProjectIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M4 4h12l4 4v12H4V4z" />
    <rect x="8" y="4" width="6" height="5" />
    <rect x="7" y="13" width="10" height="7" />
  </svg>
);

export const AutoToneIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="4" y1="19" x2="20" y2="19" />
    <line x1="6" y1="19" x2="6" y2="13" />
    <line x1="10" y1="19" x2="10" y2="8" />
    <line x1="14" y1="19" x2="14" y2="5" />
    <line x1="18" y1="19" x2="18" y2="11" />
  </svg>
);

export const ExportIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M12 3v12" />
    <polyline points="7.5 10.5 12 15 16.5 10.5" />
    <path d="M4 17v3h16v-3" />
  </svg>
);

export const UploadIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M12 15V3" />
    <polyline points="7.5 7.5 12 3 16.5 7.5" />
    <path d="M4 17v3h16v-3" />
  </svg>
);

export const FolderOpenIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M3 6h6l2 2h10v11H3V6z" />
  </svg>
);

export const HomeIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <polyline points="3 11 12 3.5 21 11" />
    <path d="M5.5 9.5V20h13V9.5" />
  </svg>
);

export const UndoIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <polyline points="8 6 3 10.5 8 15" />
    <path d="M4 10.5h11a5 5 0 0 1 0 10H12" />
  </svg>
);

export const RedoIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <polyline points="16 6 21 10.5 16 15" />
    <path d="M20 10.5H9a5 5 0 0 0 0 10h3" />
  </svg>
);

export const CompareIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="3" y="4" width="18" height="16" />
    <line x1="12" y1="2" x2="12" y2="22" />
    <rect x="12" y="4" width="9" height="16" fill="currentColor" opacity="0.22" stroke="none" />
  </svg>
);

export const HistogramIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M3 19h18" />
    <path d="M4 19V14l3-2 3 3 3-9 4 7 3-2v8" />
  </svg>
);

export const HelpIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="3" y="3" width="18" height="18" />
    <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7v.5" />
    <circle cx="12" cy="17.2" r="0.6" fill="currentColor" />
  </svg>
);

export const MoveIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="12" y1="3" x2="12" y2="21" />
    <line x1="3" y1="12" x2="21" y2="12" />
    <polyline points="9 6 12 3 15 6" />
    <polyline points="9 18 12 21 15 18" />
    <polyline points="6 9 3 12 6 15" />
    <polyline points="18 9 21 12 18 15" />
  </svg>
);

export const ZoomInIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <line x1="15.5" y1="15.5" x2="21" y2="21" />
    <line x1="10.5" y1="7.5" x2="10.5" y2="13.5" />
    <line x1="7.5" y1="10.5" x2="13.5" y2="10.5" />
  </svg>
);

export const ZoomOutIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <line x1="15.5" y1="15.5" x2="21" y2="21" />
    <line x1="7.5" y1="10.5" x2="13.5" y2="10.5" />
  </svg>
);

export const FitIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <polyline points="4 9 4 4 9 4" />
    <polyline points="15 4 20 4 20 9" />
    <polyline points="20 15 20 20 15 20" />
    <polyline points="9 20 4 20 4 15" />
  </svg>
);

export const ResetIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M4 12a8 8 0 1 1 2.3 5.6" />
    <polyline points="4 6.5 4 12 9.5 12" />
  </svg>
);

export const RotateLeftIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M5 12a7 7 0 1 0 2-5" />
    <polyline points="4 4 4 9 9 9" />
  </svg>
);

export const RotateRightIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M19 12a7 7 0 1 1-2-5" />
    <polyline points="20 4 20 9 15 9" />
  </svg>
);

export const GridIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="3" y="3" width="18" height="18" />
    <line x1="9" y1="3" x2="9" y2="21" />
    <line x1="15" y1="3" x2="15" y2="21" />
    <line x1="3" y1="9" x2="21" y2="9" />
    <line x1="3" y1="15" x2="21" y2="15" />
  </svg>
);

export const GuidesIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="12" y1="3" x2="12" y2="21" strokeDasharray="2 2" />
    <line x1="3" y1="12" x2="21" y2="12" strokeDasharray="2 2" />
    <rect x="8.5" y="8.5" width="7" height="7" />
  </svg>
);

export const ImageFrameIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="3" y="4" width="18" height="16" />
    <polyline points="4 17 9.5 11.5 14 15.5 17 12.5 20 15.5" />
    <circle cx="8.5" cy="8.5" r="1.2" />
  </svg>
);

export const CheckIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <polyline points="4.5 12.5 9.5 17.5 19.5 6.5" />
  </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="5" y1="5" x2="19" y2="19" />
    <line x1="19" y1="5" x2="5" y2="19" />
  </svg>
);

export const ChevronDownIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

export const ChevronUpIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <polyline points="6 15 12 9 18 15" />
  </svg>
);

export const ChevronLeftIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <polyline points="15 6 9 12 15 18" />
  </svg>
);

export const ArrowRightIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="4" y1="12" x2="19" y2="12" />
    <polyline points="13.5 6.5 19 12 13.5 17.5" />
  </svg>
);

export const CompareArrowsIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <polyline points="8 7 3 12 8 17" />
    <polyline points="16 7 21 12 16 17" />
    <line x1="12" y1="4" x2="12" y2="20" />
  </svg>
);

export const MailIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="3" y="5" width="18" height="14" />
    <polyline points="3 6 12 13 21 6" />
  </svg>
);

export const CopyIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="8" y="8" width="12" height="12" />
    <path d="M16 8V4H4v12h4" />
  </svg>
);

export const MenuIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="3" y1="7" x2="21" y2="7" />
    <line x1="3" y1="12" x2="21" y2="12" />
    <line x1="3" y1="17" x2="21" y2="17" />
  </svg>
);

export const SearchIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <line x1="15.5" y1="15.5" x2="20.5" y2="20.5" />
  </svg>
);

export const LinkIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M9 15l6-6" />
    <path d="M11 6l2-2a4 4 0 0 1 5.6 5.6l-2 2" />
    <path d="M13 18l-2 2a4 4 0 0 1-5.6-5.6l2-2" />
  </svg>
);

export const UnlinkIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M11 6l2-2a4 4 0 0 1 5.6 5.6l-2 2" />
    <path d="M13 18l-2 2a4 4 0 0 1-5.6-5.6l2-2" />
    <line x1="4" y1="4" x2="20" y2="20" />
  </svg>
);

export const FlipHIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="12" y1="3" x2="12" y2="21" strokeDasharray="2 2" />
    <polygon points="4 18 9.5 18 9.5 6 4 18" />
    <polygon points="20 18 14.5 18 14.5 6 20 18" />
  </svg>
);

export const FlipVIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="3" y1="12" x2="21" y2="12" strokeDasharray="2 2" />
    <polygon points="6 4 6 9.5 18 9.5 6 4" />
    <polygon points="6 20 6 14.5 18 14.5 6 20" />
  </svg>
);

export const TrashIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="4" y1="6" x2="20" y2="6" />
    <path d="M9 6V3.5h6V6" />
    <path d="M6.5 6l1 14.5h9l1-14.5" />
    <line x1="10" y1="10" x2="10" y2="16.5" />
    <line x1="14" y1="10" x2="14" y2="16.5" />
  </svg>
);

export const PlusIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="12" y1="4" x2="12" y2="20" />
    <line x1="4" y1="12" x2="20" y2="12" />
  </svg>
);

export const PipetteIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M14.5 4.5l5 5-2 2-1.5-1.5-7 7H5.5v-3.5l7-7L11 5l3.5-.5z" />
    <line x1="3.5" y1="20.5" x2="6" y2="18" />
  </svg>
);

export const RetouchIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <circle cx="12" cy="12" r="7.5" />
    <circle cx="12" cy="12" r="2.5" />
    <line x1="12" y1="2" x2="12" y2="4.5" />
    <line x1="12" y1="19.5" x2="12" y2="22" />
    <line x1="2" y1="12" x2="4.5" y2="12" />
    <line x1="19.5" y1="12" x2="22" y2="12" />
  </svg>
);

export const HighlighterIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M15 4l5 5-9.5 9.5H6v-4.5L15 4z" />
    <line x1="4" y1="20" x2="19" y2="20" />
  </svg>
);

export const GlowStrokeIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M4 17C8 7 16 17 20 7" />
    <circle cx="4" cy="17" r="1.5" />
    <circle cx="20" cy="7" r="1.5" />
  </svg>
);

export const LineIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="4" y1="19" x2="20" y2="5" />
  </svg>
);

export const RectIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="4" y="5" width="16" height="14" />
  </svg>
);

export const CircleIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <circle cx="12" cy="12" r="8" />
  </svg>
);

export const ArrowVectorIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="5" y1="19" x2="19" y2="5" />
    <polyline points="10 5 19 5 19 14" />
  </svg>
);

export const TriangleIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <polygon points="12 4 20.5 19 3.5 19 12 4" />
  </svg>
);

export const StarGeoIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <polygon points="12 3.5 14.6 9.1 20.7 9.9 16.2 14.1 17.4 20.2 12 17.2 6.6 20.2 7.8 14.1 3.3 9.9 9.4 9.1 12 3.5" />
  </svg>
);

export const HeartGeoIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M12 20L4.5 12.2a4.8 4.8 0 0 1 6.8-6.8L12 6.2l.7-.8a4.8 4.8 0 0 1 6.8 6.8L12 20z" />
  </svg>
);

export const DiamondIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <polygon points="12 3 21 12 12 21 3 12 12 3" />
  </svg>
);

export const HexagonIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <polygon points="12 3 19.8 7.5 19.8 16.5 12 21 4.2 16.5 4.2 7.5 12 3" />
  </svg>
);

export const BoldIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7V5z" />
    <path d="M7 12h7a3.5 3.5 0 0 1 0 7H7v-7z" />
  </svg>
);

export const ItalicIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="10" y1="5" x2="18" y2="5" />
    <line x1="6" y1="19" x2="14" y2="19" />
    <line x1="14" y1="5" x2="10" y2="19" />
  </svg>
);

export const UnderlineIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M7 5v6.5a5 5 0 0 0 10 0V5" />
    <line x1="5" y1="19.5" x2="19" y2="19.5" />
  </svg>
);

export const AlignLeftIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="4" y1="6" x2="20" y2="6" />
    <line x1="4" y1="12" x2="15" y2="12" />
    <line x1="4" y1="18" x2="18" y2="18" />
  </svg>
);

export const AlignCenterIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="4" y1="6" x2="20" y2="6" />
    <line x1="6.5" y1="12" x2="17.5" y2="12" />
    <line x1="5" y1="18" x2="19" y2="18" />
  </svg>
);

export const AlignRightIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="4" y1="6" x2="20" y2="6" />
    <line x1="9" y1="12" x2="20" y2="12" />
    <line x1="6" y1="18" x2="20" y2="18" />
  </svg>
);

export const ClipboardIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="5" y="5" width="14" height="16" />
    <rect x="9" y="3" width="6" height="4" />
  </svg>
);

export const GlyphStampIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="4" y="4" width="16" height="16" />
    <line x1="8" y1="12" x2="16" y2="12" />
    <line x1="12" y1="8" x2="12" y2="16" />
  </svg>
);

export const EyeIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M2.5 12s3.8-6 9.5-6 9.5 6 9.5 6-3.8 6-9.5 6-9.5-6-9.5-6z" />
    <circle cx="12" cy="12" r="2.5" />
  </svg>
);

export const EyeOffIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M3 12s3.8-6 9-6c2 0 3.8.7 5.2 1.7" />
    <path d="M21 12s-3.8 6-9 6c-2 0-3.8-.7-5.2-1.7" />
    <line x1="3.5" y1="3.5" x2="20.5" y2="20.5" />
  </svg>
);

export const LockIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="5" y="11" width="14" height="9" />
    <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
  </svg>
);

export const UnlockIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="5" y="11" width="14" height="9" />
    <path d="M8 11V7.5a4 4 0 0 1 7.5-2" />
  </svg>
);

export const PencilIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <path d="M15 4l5 5-11 11H4v-5L15 4z" />
  </svg>
);

export const ArrowUpIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="12" y1="19" x2="12" y2="5" />
    <polyline points="6.5 10.5 12 5 17.5 10.5" />
  </svg>
);

export const ArrowDownIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <polyline points="6.5 13.5 12 19 17.5 13.5" />
  </svg>
);

export const GroupIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="3" y="4" width="18" height="16" strokeDasharray="3 2" />
    <rect x="7" y="8" width="10" height="8" />
  </svg>
);

export const StorageIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="3" y="5" width="18" height="14" />
    <line x1="3" y1="14" x2="21" y2="14" />
    <circle cx="17" cy="16.5" r="0.7" fill="currentColor" />
  </svg>
);

export const VideoIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="2.5" y="5" width="14" height="14" />
    <polygon points="16.5 9.5 21.5 6.5 21.5 17.5 16.5 14.5 16.5 9.5" />
  </svg>
);

export const PlayIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <polygon points="7 5 19 12 7 19 7 5" fill="currentColor" />
  </svg>
);

export const PauseIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <rect x="6" y="5" width="4" height="14" fill="currentColor" />
    <rect x="14" y="5" width="4" height="14" fill="currentColor" />
  </svg>
);

export const ScissorsIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <circle cx="6.5" cy="7" r="2.5" />
    <circle cx="6.5" cy="17" r="2.5" />
    <line x1="8.7" y1="8.3" x2="20" y2="16" />
    <line x1="8.7" y1="15.7" x2="20" y2="8" />
  </svg>
);

export const VolumeIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <polygon points="4 9 9 9 14 5 14 19 9 15 4 15 4 9" />
    <path d="M17.5 8.5a5 5 0 0 1 0 7" />
  </svg>
);

export const VolumeMuteIcon: React.FC<IconProps> = ({ className }) => (
  <svg {...base(className)}>
    <polygon points="4 9 9 9 14 5 14 19 9 15 4 15 4 9" />
    <line x1="17" y1="9" x2="21.5" y2="15" />
    <line x1="21.5" y1="9" x2="17" y2="15" />
  </svg>
);

