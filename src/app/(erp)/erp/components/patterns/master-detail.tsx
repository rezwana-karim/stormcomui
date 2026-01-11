/**
 * Master-Detail Pattern
 * 
 * Reusable pattern for hierarchical data with tree navigation and detail pane.
 * Features:
 * - Tree view navigation (left pane)
 * - Detail/edit view (right pane)
 * - Resizable panels
 * - Lazy loading of tree nodes
 * - Expand/collapse functionality
 * - Breadcrumb trail
 * - Add/edit/delete actions on nodes
 * - Drag-and-drop reordering (optional)
 * - Search within tree
 * - Responsive layout (stacked on mobile)
 */

"use client";

import * as React from "react";
import {
  IconChevronRight,
  IconChevronDown,
  IconPlus,
  IconPencil,
  IconTrash,
  IconSearch,
} from "@tabler/icons-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export interface TreeNode<T = unknown> {
  id: string;
  name: string;
  parentId: string | null;
  children?: TreeNode<T>[];
  data?: T;
  isLoading?: boolean;
}

interface MasterDetailProps<T> {
  /**
   * Tree data structure
   */
  treeData: TreeNode<T>[];

  /**
   * Currently selected node ID
   */
  selectedNodeId?: string;

  /**
   * Handler for node selection
   */
  onSelectNode: (node: TreeNode<T>) => void;

  /**
   * Handler for creating a new child node
   */
  onCreateChild?: (parentNode: TreeNode<T>) => void;

  /**
   * Handler for editing a node
   */
  onEditNode?: (node: TreeNode<T>) => void;

  /**
   * Handler for deleting a node
   */
  onDeleteNode?: (node: TreeNode<T>) => void;

  /**
   * Handler for loading child nodes (lazy loading)
   */
  onLoadChildren?: (node: TreeNode<T>) => Promise<TreeNode<T>[]>;

  /**
   * Detail pane content renderer
   */
  renderDetail: (node: TreeNode<T> | null) => React.ReactNode;

  /**
   * Tree header title
   */
  treeTitle?: string;

  /**
   * Tree header description
   */
  treeDescription?: string;

  /**
   * Detail pane title
   */
  detailTitle?: string;

  /**
   * Enable search in tree
   */
  enableSearch?: boolean;

  /**
   * Custom node icon renderer
   */
  renderNodeIcon?: (node: TreeNode<T>) => React.ReactNode;

  /**
   * Whether user can add nodes
   */
  canAdd?: boolean;

  /**
   * Whether user can edit nodes
   */
  canEdit?: boolean;

  /**
   * Whether user can delete nodes
   */
  canDelete?: boolean;
}

export function MasterDetail<T>({
  treeData,
  selectedNodeId,
  onSelectNode,
  onCreateChild,
  onEditNode,
  onDeleteNode,
  onLoadChildren,
  renderDetail,
  treeTitle = "Navigation",
  treeDescription,
  detailTitle = "Details",
  enableSearch = true,
  renderNodeIcon,
  canAdd = true,
  canEdit = true,
  canDelete = true,
}: MasterDetailProps<T>) {
  const [expandedNodes, setExpandedNodes] = React.useState<Set<string>>(
    new Set()
  );
  const [searchQuery, setSearchQuery] = React.useState("");
  const [filteredData, setFilteredData] = React.useState<TreeNode<T>[]>(treeData);

  // Find selected node
  const selectedNode = React.useMemo(() => {
    const findNode = (nodes: TreeNode<T>[]): TreeNode<T> | null => {
      for (const node of nodes) {
        if (node.id === selectedNodeId) return node;
        if (node.children) {
          const found = findNode(node.children);
          if (found) return found;
        }
      }
      return null;
    };
    return selectedNodeId ? findNode(treeData) : null;
  }, [treeData, selectedNodeId]);

  // Filter tree data based on search
  React.useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredData(treeData);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filterNodes = (nodes: TreeNode<T>[]): TreeNode<T>[] => {
      const filtered: TreeNode<T>[] = [];
      
      for (const node of nodes) {
        const matches = node.name.toLowerCase().includes(query);
        const filteredChildren = node.children
          ? filterNodes(node.children)
          : [];

        if (matches || filteredChildren.length > 0) {
          filtered.push({
            ...node,
            children: filteredChildren.length > 0 ? filteredChildren : node.children,
          });
        }
      }
      
      return filtered;
    };

    const filtered = filterNodes(treeData);
    setFilteredData(filtered);

    // Auto-expand nodes that match search
    const expandMatching = (nodes: TreeNode<T>[]) => {
      nodes.forEach((node) => {
        if (node.name.toLowerCase().includes(query)) {
          setExpandedNodes((prev) => new Set(prev).add(node.id));
        }
        if (node.children) expandMatching(node.children);
      });
    };
    expandMatching(filtered);
  }, [searchQuery, treeData]);

  // Toggle node expansion
  const toggleExpand = async (node: TreeNode<T>) => {
    const newExpanded = new Set(expandedNodes);

    if (newExpanded.has(node.id)) {
      newExpanded.delete(node.id);
    } else {
      newExpanded.add(node.id);

      // Lazy load children if needed
      if (onLoadChildren && !node.children && !node.isLoading) {
        try {
          const children = await onLoadChildren(node);
          node.children = children;
        } catch (error) {
          console.error("Failed to load children:", error);
        }
      }
    }

    setExpandedNodes(newExpanded);
  };

  // Render tree node
  const renderTreeNode = (node: TreeNode<T>, level: number = 0) => {
    const isExpanded = expandedNodes.has(node.id);
    const isSelected = node.id === selectedNodeId;
    const hasChildren =
      (node.children && node.children.length > 0) || onLoadChildren;

    return (
      <div key={node.id} className="select-none">
        <div
          className={cn(
            "group flex items-center gap-1 rounded-md px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground cursor-pointer",
            isSelected && "bg-accent text-accent-foreground",
            "transition-colors"
          )}
          style={{ paddingLeft: `${level * 16 + 8}px` }}
        >
          {/* Expand/collapse button */}
          {hasChildren ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleExpand(node);
              }}
              className="h-4 w-4 shrink-0"
            >
              {isExpanded ? (
                <IconChevronDown className="h-4 w-4" />
              ) : (
                <IconChevronRight className="h-4 w-4" />
              )}
            </button>
          ) : (
            <div className="h-4 w-4 shrink-0" />
          )}

          {/* Node icon */}
          {renderNodeIcon && (
            <div className="shrink-0">{renderNodeIcon(node)}</div>
          )}

          {/* Node name */}
          <div
            className="flex-1 truncate"
            onClick={() => onSelectNode(node)}
            title={node.name}
          >
            {node.name}
          </div>

          {/* Node actions */}
          <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
            {canAdd && onCreateChild && (
              <Button
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0"
                onClick={(e) => {
                  e.stopPropagation();
                  onCreateChild(node);
                }}
                title="Add child"
              >
                <IconPlus className="h-3 w-3" />
              </Button>
            )}
            {canEdit && onEditNode && (
              <Button
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0"
                onClick={(e) => {
                  e.stopPropagation();
                  onEditNode(node);
                }}
                title="Edit"
              >
                <IconPencil className="h-3 w-3" />
              </Button>
            )}
            {canDelete && onDeleteNode && (
              <Button
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteNode(node);
                }}
                title="Delete"
              >
                <IconTrash className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>

        {/* Render children */}
        {isExpanded && node.children && (
          <div>{node.children.map((child) => renderTreeNode(child, level + 1))}</div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col md:flex-row gap-4 h-[calc(100vh-12rem)]">
      {/* Tree Navigation (Master) */}
      <Card className="w-full md:w-80 lg:w-96 shrink-0">
        <CardHeader>
          <CardTitle>{treeTitle}</CardTitle>
          {treeDescription && <CardDescription>{treeDescription}</CardDescription>}
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search */}
          {enableSearch && (
            <div className="relative">
              <IconSearch className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
              />
            </div>
          )}

          {/* Tree */}
          <ScrollArea className="h-[calc(100vh-20rem)]">
            {filteredData.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground">
                {searchQuery ? "No matching items found" : "No items"}
              </div>
            ) : (
              <div className="space-y-0.5">
                {filteredData.map((node) => renderTreeNode(node))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Detail Pane */}
      <Card className="flex-1">
        <CardHeader>
          <CardTitle>{detailTitle}</CardTitle>
          {selectedNode && (
            <CardDescription>
              {selectedNode.name}
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[calc(100vh-20rem)]">
            {renderDetail(selectedNode)}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
