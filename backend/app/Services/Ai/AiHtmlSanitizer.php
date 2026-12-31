<?php

namespace App\Services\Ai;

use DOMDocument;
use DOMElement;
use DOMNode;
use DOMText;

/**
 * Sanitizes AI-generated HTML against the same allow-list the public
 * website uses (see ProseContent on the frontend). Generated markup is
 * never trusted: scripts, event handlers and unsafe URLs are removed.
 */
class AiHtmlSanitizer
{
    /** @var array<string, true> */
    private const ALLOWED_TAGS = [
        'p' => true, 'h2' => true, 'h3' => true, 'h4' => true,
        'ul' => true, 'ol' => true, 'li' => true,
        'a' => true, 'strong' => true, 'em' => true, 'b' => true, 'i' => true,
        'blockquote' => true, 'code' => true, 'pre' => true, 'br' => true,
    ];

    /** @var array<string, true> Removed together with their subtree. */
    private const DROP_TAGS = [
        'script' => true, 'style' => true, 'iframe' => true, 'object' => true,
        'embed' => true, 'form' => true, 'input' => true, 'button' => true,
        'svg' => true, 'math' => true, 'link' => true, 'meta' => true,
        'title' => true, 'head' => true, 'img' => true, 'video' => true,
        'audio' => true, 'source' => true,
    ];

    public function sanitize(string $html): string
    {
        if (trim($html) === '') {
            return '';
        }

        $document = new DOMDocument;
        $previous = libxml_use_internal_errors(true);
        $document->loadHTML(
            '<?xml encoding="UTF-8"><div id="__ai_root">'.$html.'</div>',
            LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD,
        );
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        $root = $document->getElementById('__ai_root');

        if ($root === null) {
            return '';
        }

        $this->cleanChildren($root);

        $output = '';
        foreach (iterator_to_array($root->childNodes) as $child) {
            $output .= $document->saveHTML($child);
        }

        return trim($output);
    }

    private function cleanChildren(DOMNode $node): void
    {
        // Snapshot first: we mutate the tree while walking.
        $children = iterator_to_array($node->childNodes);

        foreach ($children as $child) {
            if ($child instanceof DOMText) {
                continue;
            }

            if (! $child instanceof DOMElement) {
                $node->removeChild($child);

                continue;
            }

            $tag = strtolower($child->tagName);

            if (isset(self::DROP_TAGS[$tag])) {
                $node->removeChild($child);

                continue;
            }

            $this->cleanChildren($child);

            if (! isset(self::ALLOWED_TAGS[$tag])) {
                // Unwrap: keep the (cleaned) children, drop the wrapper tag.
                while ($child->firstChild !== null) {
                    $node->insertBefore($child->firstChild, $child);
                }
                $node->removeChild($child);

                continue;
            }

            $this->cleanElement($child, $tag);
        }
    }

    private function cleanElement(DOMElement $element, string $tag): void
    {
        $href = $tag === 'a' ? trim($element->getAttribute('href')) : null;
        $title = $tag === 'a' ? $element->getAttribute('title') : null;

        foreach (iterator_to_array($element->attributes) as $attribute) {
            $element->removeAttribute($attribute->nodeName);
        }

        if ($tag === 'a') {
            if ($href !== null && $href !== '' && $this->isSafeHref($href)) {
                $element->setAttribute('href', $href);
            }
            if ($title !== null && $title !== '') {
                $element->setAttribute('title', $title);
            }
            $element->setAttribute('rel', 'noopener noreferrer');
        }
    }

    private function isSafeHref(string $href): bool
    {
        if (preg_match('/\s/', $href)) {
            return false;
        }

        if (str_starts_with($href, '/')) {
            return ! str_starts_with($href, '//');
        }

        $scheme = strtolower((string) parse_url($href, PHP_URL_SCHEME));

        return in_array($scheme, ['http', 'https', 'mailto'], true);
    }
}
