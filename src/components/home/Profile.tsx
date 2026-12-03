'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import {
    EnvelopeIcon,
    AcademicCapIcon,
    HeartIcon,
    MapPinIcon,
    ChevronLeftIcon,
    ChevronRightIcon
} from '@heroicons/react/24/outline';
import { MapPinIcon as MapPinSolidIcon, EnvelopeIcon as EnvelopeSolidIcon } from '@heroicons/react/24/solid';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { Github, Linkedin, Pin } from 'lucide-react';
import { SiteConfig } from '@/lib/config';

// Custom ORCID icon component
const OrcidIcon = ({ className }: { className?: string }) => (
    <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className={className}
        xmlns="http://www.w3.org/2000/svg"
    >
        <path d="M12 0C5.372 0 0 5.372 0 12s5.372 12 12 12 12-5.372 12-12S18.628 0 12 0zM7.369 4.378c.525 0 .947.431.947.947s-.422.947-.947.947a.95.95 0 0 1-.947-.947c0-.525.422-.947.947-.947zm-.722 3.038h1.444v10.041H6.647V7.416zm3.562 0h3.9c3.712 0 5.344 2.653 5.344 5.025 0 2.578-2.016 5.025-5.325 5.025h-3.919V7.416zm1.444 1.303v7.444h2.297c3.272 0 4.022-2.484 4.022-3.722 0-2.016-1.284-3.722-4.097-3.722h-2.222z" />
    </svg>
);

const LIKE_ENDPOINT = '/api/like';
const LIKE_STORAGE_KEY = 'prism-site-user-liked';
// Set once and never cleared, so toggling the button off and on again cannot
// add a second count for the same browser.
const LIKE_COUNTED_KEY = 'prism-site-like-counted';
// Pre-dates the counter, when the button was cosmetic. Honoured so returning
// visitors keep their "Liked" state instead of seeing the button reset.
const LEGACY_LIKE_KEY = 'jiale-website-user-liked';

interface ProfileProps {
    author: SiteConfig['author'];
    social: SiteConfig['social'];
    features: SiteConfig['features'];
    researchInterests?: string[];
}

export default function Profile({ author, social, features, researchInterests }: ProfileProps) {

    const [hasLiked, setHasLiked] = useState(false);
    const [likeCount, setLikeCount] = useState<number | null>(null);
    // Monotonic id of the newest like request; older responses are discarded.
    const likeRequestSeq = useRef(0);
    const [showThanks, setShowThanks] = useState(false);
    const [showAddress, setShowAddress] = useState(false);
    const [isAddressPinned, setIsAddressPinned] = useState(false);
    const [showEmail, setShowEmail] = useState(false);
    const [isEmailPinned, setIsEmailPinned] = useState(false);
    const [lastClickedTooltip, setLastClickedTooltip] = useState<'email' | 'address' | null>(null);

    // Profile photos: use the `avatars` list if provided, else the single `avatar`
    const photos = author.avatars && author.avatars.length > 0 ? author.avatars : [author.avatar];
    const [photoIndex, setPhotoIndex] = useState(0);
    const showPhoto = (i: number) => setPhotoIndex((i + photos.length) % photos.length);

    // Auto-advance through photos when more than one is configured
    useEffect(() => {
        if (photos.length <= 1) return;
        const id = setInterval(() => {
            setPhotoIndex((prev) => (prev + 1) % photos.length);
        }, 4000);
        return () => clearInterval(id);
    }, [photos.length]);

    // Restore this visitor's like state, then fetch the running total.
    // The total stays null if the API is unreachable (e.g. `next dev`, where
    // Pages Functions don't run), and the button simply hides the count.
    useEffect(() => {
        if (!features.enable_likes) return;

        if (localStorage.getItem(LIKE_STORAGE_KEY) === 'true') {
            setHasLiked(true);
        } else if (localStorage.getItem(LEGACY_LIKE_KEY) === 'true') {
            setHasLiked(true);
            localStorage.setItem(LIKE_STORAGE_KEY, 'true');
            localStorage.removeItem(LEGACY_LIKE_KEY);
        }

        const seq = ++likeRequestSeq.current;
        fetch(LIKE_ENDPOINT)
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                // A click can resolve before this does; don't let the
                // pre-click total overwrite the fresher one.
                if (seq !== likeRequestSeq.current) return;
                if (typeof data?.total === 'number') setLikeCount(data.total);
            })
            .catch(() => {
                /* offline or no API: leave the count hidden */
            });
    }, [features.enable_likes]);

    const handleLike = () => {
        const liked = !hasLiked;
        setHasLiked(liked);

        if (liked) {
            localStorage.setItem(LIKE_STORAGE_KEY, 'true');
            setShowThanks(true);
            setTimeout(() => setShowThanks(false), 2000);
        } else {
            localStorage.removeItem(LIKE_STORAGE_KEY);
            setShowThanks(false);
        }

        // The total counts distinct browsers, so it moves only on the first
        // like from this one. Un-liking and liking again is visual only, and
        // the server has no `unlike` to call.
        if (!liked || localStorage.getItem(LIKE_COUNTED_KEY) === 'true') return;
        localStorage.setItem(LIKE_COUNTED_KEY, 'true');

        setLikeCount((prev) => (prev === null ? prev : prev + 1));

        const seq = ++likeRequestSeq.current;
        fetch(LIKE_ENDPOINT, { method: 'POST' })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (seq !== likeRequestSeq.current) return;
                if (typeof data?.total === 'number') setLikeCount(data.total);
            })
            .catch(() => {
                /* the optimistic count stands; it refreshes on next load */
            });
    };

    const socialLinks = [
        ...(social.email ? [{
            name: 'Email',
            href: `mailto:${social.email}`,
            icon: EnvelopeIcon,
            isEmail: true,
        }] : []),
        ...(social.location || social.location_details ? [{
            name: 'Location',
            href: social.location_url || '#',
            icon: MapPinIcon,
            isLocation: true,
        }] : []),
        ...(social.google_scholar ? [{
            name: 'Google Scholar',
            href: social.google_scholar,
            icon: AcademicCapIcon,
        }] : []),
        ...(social.orcid ? [{
            name: 'ORCID',
            href: social.orcid,
            icon: OrcidIcon,
        }] : []),
        ...(social.github ? [{
            name: 'GitHub',
            href: social.github,
            icon: Github,
        }] : []),
        ...(social.linkedin ? [{
            name: 'LinkedIn',
            href: social.linkedin,
            icon: Linkedin,
        }] : []),
    ];

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="sticky top-8"
        >
            {/* Profile Image (crossfades between photos if multiple are configured) */}
            <div className="w-64 h-64 mx-auto mb-3 rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105 relative">
                <AnimatePresence>
                    <motion.div
                        key={photoIndex}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 1 }}
                        className="absolute inset-0"
                    >
                        <Image
                            src={photos[photoIndex]}
                            alt={author.name}
                            width={256}
                            height={256}
                            className="w-full h-full object-cover object-center"
                            priority
                        />
                    </motion.div>
                </AnimatePresence>

                {/* Click the left / right of the photo to switch */}
                {photos.length > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={() => showPhoto(photoIndex - 1)}
                            aria-label="Previous photo"
                            className="group absolute inset-y-0 left-0 z-10 flex w-1/2 items-center justify-start px-2 focus:outline-none cursor-pointer"
                        >
                            <ChevronLeftIcon className="h-6 w-6 text-white opacity-0 drop-shadow-md transition-opacity duration-200 group-hover:opacity-90" />
                        </button>
                        <button
                            type="button"
                            onClick={() => showPhoto(photoIndex + 1)}
                            aria-label="Next photo"
                            className="group absolute inset-y-0 right-0 z-10 flex w-1/2 items-center justify-end px-2 focus:outline-none cursor-pointer"
                        >
                            <ChevronRightIcon className="h-6 w-6 text-white opacity-0 drop-shadow-md transition-opacity duration-200 group-hover:opacity-90" />
                        </button>
                    </>
                )}
            </div>

            {/* Photo dots (only when multiple photos) */}
            {photos.length > 1 && (
                <div className="flex justify-center gap-1.5 mb-6">
                    {photos.map((_, i) => (
                        <button
                            key={i}
                            onClick={() => setPhotoIndex(i)}
                            aria-label={`Show photo ${i + 1}`}
                            className={`h-1.5 rounded-full transition-all duration-300 ${i === photoIndex
                                ? 'w-4 bg-accent'
                                : 'w-1.5 bg-neutral-300 dark:bg-neutral-700 hover:bg-neutral-400'
                                }`}
                        />
                    ))}
                </div>
            )}

            {/* Name and Title */}
            <div className="text-center mb-6">
                <h1 className="text-2xl font-serif font-bold text-primary mb-2 text-balance">
                    {author.name}
                </h1>
                <p className="text-lg text-accent font-medium mb-1">
                    {author.title}
                </p>
                <p className="text-neutral-600 mb-2">
                    {author.institution}
                </p>
            </div>

            {/* Contact Links */}
            <div className="flex flex-wrap justify-center gap-3 sm:gap-4 mb-6 relative px-2">
                {socialLinks.map((link) => {
                    const IconComponent = link.icon;
                    if (link.isLocation) {
                        return (
                            <div key={link.name} className="relative">
                                <button
                                    onMouseEnter={() => {
                                        if (!isAddressPinned) setShowAddress(true);
                                        setLastClickedTooltip('address');
                                    }}
                                    onMouseLeave={() => !isAddressPinned && setShowAddress(false)}
                                    onClick={() => {
                                        setIsAddressPinned(!isAddressPinned);
                                        setShowAddress(!isAddressPinned);
                                        setLastClickedTooltip('address');
                                    }}
                                    className={`p-2 sm:p-2 transition-colors duration-200 ${isAddressPinned
                                        ? 'text-accent'
                                        : 'text-neutral-600 dark:text-neutral-400 hover:text-accent'
                                        }`}
                                    aria-label={link.name}
                                >
                                    {isAddressPinned ? (
                                        <MapPinSolidIcon className="h-5 w-5" />
                                    ) : (
                                        <MapPinIcon className="h-5 w-5" />
                                    )}
                                </button>

                                {/* Address tooltip */}
                                <AnimatePresence>
                                    {(showAddress || isAddressPinned) && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10, scale: 0.8 }}
                                            animate={{ opacity: 1, y: -10, scale: 1 }}
                                            exit={{ opacity: 0, y: -20, scale: 0.8 }}
                                            className={`absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-full bg-neutral-800 text-white px-4 py-3 rounded-lg text-sm font-medium shadow-lg max-w-[calc(100vw-2rem)] sm:max-w-none sm:whitespace-nowrap ${lastClickedTooltip === 'address' ? 'z-20' : 'z-10'
                                                }`}
                                            onMouseEnter={() => {
                                                if (!isAddressPinned) setShowAddress(true);
                                                setLastClickedTooltip('address');
                                            }}
                                            onMouseLeave={() => !isAddressPinned && setShowAddress(false)}
                                        >
                                            <div className="text-center">
                                                <div className="flex items-center justify-center space-x-2 mb-1">
                                                    <p className="font-semibold">{social.location_details?.length ? 'Work Address' : 'Location'}</p>
                                                    {!isAddressPinned && (
                                                        <div className="flex items-center space-x-0.5 text-xs text-neutral-400 opacity-60">
                                                            <Pin className="h-2.5 w-2.5" />
                                                            <span className="hidden sm:inline">Click</span>
                                                        </div>
                                                    )}
                                                </div>
                                                {social.location_details?.length ? (
                                                    social.location_details.map((line, i) => (
                                                        <p key={i} className="break-words">{line}</p>
                                                    ))
                                                ) : (
                                                    <p className="break-words">{social.location}</p>
                                                )}
                                                {social.location_url && (
                                                    <div className="mt-2 flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2 justify-center">
                                                        <a
                                                            href={social.location_url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center justify-center space-x-2 bg-accent hover:bg-accent-dark text-white px-3 py-1 rounded-md text-xs font-medium transition-colors duration-200 w-full sm:w-auto"
                                                        >
                                                            <MapPinIcon className="h-4 w-4" />
                                                            <span>Google Map</span>
                                                        </a>
                                                    </div>
                                                )}

                                            </div>
                                            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-neutral-800"></div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        );
                    }
                    if (link.isEmail) {
                        return (
                            <div key={link.name} className="relative">
                                <button
                                    onMouseEnter={() => {
                                        if (!isEmailPinned) setShowEmail(true);
                                        setLastClickedTooltip('email');
                                    }}
                                    onMouseLeave={() => !isEmailPinned && setShowEmail(false)}
                                    onClick={() => {
                                        setIsEmailPinned(!isEmailPinned);
                                        setShowEmail(!isEmailPinned);
                                        setLastClickedTooltip('email');
                                    }}
                                    className={`p-2 sm:p-2 transition-colors duration-200 ${isEmailPinned
                                        ? 'text-accent'
                                        : 'text-neutral-600 dark:text-neutral-400 hover:text-accent'
                                        }`}
                                    aria-label={link.name}
                                >
                                    {isEmailPinned ? (
                                        <EnvelopeSolidIcon className="h-5 w-5" />
                                    ) : (
                                        <EnvelopeIcon className="h-5 w-5" />
                                    )}
                                </button>

                                {/* Email tooltip */}
                                <AnimatePresence>
                                    {(showEmail || isEmailPinned) && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10, scale: 0.8 }}
                                            animate={{ opacity: 1, y: -10, scale: 1 }}
                                            exit={{ opacity: 0, y: -20, scale: 0.8 }}
                                            className={`absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-full bg-neutral-800 text-white px-4 py-3 rounded-lg text-sm font-medium shadow-lg max-w-[calc(100vw-2rem)] sm:max-w-none sm:whitespace-nowrap ${lastClickedTooltip === 'email' ? 'z-20' : 'z-10'
                                                }`}
                                            onMouseEnter={() => {
                                                if (!isEmailPinned) setShowEmail(true);
                                                setLastClickedTooltip('email');
                                            }}
                                            onMouseLeave={() => !isEmailPinned && setShowEmail(false)}
                                        >
                                            <div className="text-center">
                                                <div className="flex items-center justify-center space-x-2 mb-1">
                                                    <p className="font-semibold">Email</p>
                                                    {!isEmailPinned && (
                                                        <div className="flex items-center space-x-0.5 text-xs text-neutral-400 opacity-60">
                                                            <Pin className="h-2.5 w-2.5" />
                                                            <span className="hidden sm:inline">Click</span>
                                                        </div>
                                                    )}
                                                </div>
                                                <p className="break-words">{social.email?.replace('@', ' (at) ')}</p>
                                                <div className="mt-2">
                                                    <a
                                                        href={link.href}
                                                        className="inline-flex items-center justify-center space-x-2 bg-accent hover:bg-accent-dark text-white px-3 py-1 rounded-md text-xs font-medium transition-colors duration-200 w-full sm:w-auto"
                                                    >
                                                        <EnvelopeIcon className="h-4 w-4" />
                                                        <span className="sm:hidden">Send</span>
                                                        <span className="hidden sm:inline">Send Email</span>
                                                    </a>
                                                </div>
                                            </div>
                                            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-neutral-800"></div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        );
                    }
                    return (
                        <a
                            key={link.name}
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 sm:p-2 text-neutral-600 dark:text-neutral-400 hover:text-accent transition-colors duration-200"
                            aria-label={link.name}
                        >
                            <IconComponent className="h-5 w-5" />
                        </a>
                    );
                })}
            </div>

            {/* Research Interests */}
            {researchInterests && researchInterests.length > 0 && (
                <div className="bg-neutral-100 dark:bg-neutral-800 rounded-lg p-4 mb-6 hover:shadow-lg transition-all duration-200 hover:scale-[1.02]">
                    <h3 className="font-semibold text-primary mb-3">Research Interests</h3>
                    <div className="space-y-2 text-sm text-neutral-700 dark:text-neutral-500">
                        {researchInterests.map((interest, index) => (
                            <div key={index}>{interest}</div>
                        ))}
                    </div>
                </div>
            )}

            {/* Like Button */}
            {features.enable_likes && (
                <div className="flex justify-center">
                    <div className="relative">
                        <motion.button
                            onClick={handleLike}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 ${hasLiked
                                ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'
                                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-500 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400 cursor-pointer'
                                }`}
                        >
                            {hasLiked ? (
                                <HeartSolidIcon className="h-4 w-4" />
                            ) : (
                                <HeartIcon className="h-4 w-4" />
                            )}
                            <span>
                                {hasLiked ? 'Liked' : 'Like'}
                                {likeCount !== null && ` · ${likeCount}`}
                            </span>
                        </motion.button>

                        {/* Thanks bubble */}
                        <AnimatePresence>
                            {showThanks && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10, scale: 0.8 }}
                                    animate={{ opacity: 1, y: -10, scale: 1 }}
                                    exit={{ opacity: 0, y: -20, scale: 0.8 }}
                                    className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-full bg-accent text-white px-4 py-2 rounded-lg text-sm font-medium shadow-lg whitespace-nowrap"
                                >
                                    Thanks! 😊
                                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-accent"></div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            )}
        </motion.div>
    );
}
